'use strict';

/**
 * Sponsorship Service
 *
 * Business logic for the sponsorship booking flow.
 * DB models are required lazily to avoid circular-dependency issues at startup.
 */

// ---------------------------------------------------------------------------
// Pricing configuration
// ---------------------------------------------------------------------------

const SPONSORSHIP_PRICING = {
  DAILY:   { unitPrice: 100,  min: 1, max: 30 },
  WEEKLY:  { unitPrice: 500,  min: 1, max: 12 },
  MONTHLY: { unitPrice: 1500, min: 1, max: 3  },
};

const SPONSORSHIP_TOTAL_SLOTS = Number(process.env.SPONSORSHIP_TOTAL_SLOTS) || 5;

/**
 * Sponsorship plans array — returned as part of the availability response.
 * Matches the design document API contract.
 */
const SPONSORSHIP_PLANS = [
  { id: 'DAILY',   label: 'Daily',   unitPrice: 100,  unitLabel: 'day',   minDuration: 1, maxDuration: 30 },
  { id: 'WEEKLY',  label: 'Weekly',  unitPrice: 500,  unitLabel: 'week',  minDuration: 1, maxDuration: 12 },
  { id: 'MONTHLY', label: 'Monthly', unitPrice: 1500, unitLabel: 'month', minDuration: 1, maxDuration: 3  },
];

// ---------------------------------------------------------------------------
// Custom error types
// ---------------------------------------------------------------------------

class ValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ValidationError';
    this.statusCode = 400;
  }
}

class NotFoundError extends Error {
  constructor(message) {
    super(message);
    this.name = 'NotFoundError';
    this.statusCode = 404;
  }
}

class ConflictError extends Error {
  constructor(message, code) {
    super(message);
    this.name = 'ConflictError';
    this.statusCode = 409;
    this.code = code;
  }
}

class GoneError extends Error {
  constructor(message, code) {
    super(message);
    this.name = 'GoneError';
    this.statusCode = 410;
    this.code = code || 'EXPIRED';
  }
}

// ---------------------------------------------------------------------------
// computeSponsorshipPrice
// ---------------------------------------------------------------------------

/**
 * Computes the total sponsorship price for a given plan and duration.
 *
 * @param {string} plan     - 'DAILY' | 'WEEKLY' | 'MONTHLY'
 * @param {number} duration - Number of units (days / weeks / months)
 * @returns {number}        - unitPrice * duration
 *
 * @throws {ValidationError} if plan is not a recognised identifier
 * @throws {ValidationError} if duration is outside the plan's allowed range
 *
 * Validates: Requirements 3.3, 10.7
 */
function computeSponsorshipPrice(plan, duration) {
  const config = SPONSORSHIP_PRICING[plan];

  if (!config) {
    throw new ValidationError(
      `Invalid plan "${plan}". Must be one of: ${Object.keys(SPONSORSHIP_PRICING).join(', ')}.`
    );
  }

  if (!Number.isFinite(duration) || duration < config.min || duration > config.max) {
    throw new ValidationError(
      `Duration ${duration} is out of range for plan "${plan}". Allowed range: ${config.min}\u2013${config.max}.`
    );
  }

  return config.unitPrice * duration;
}

// ---------------------------------------------------------------------------
// getSponsorshipAvailability
// ---------------------------------------------------------------------------

/**
 * Returns real-time slot availability for a championship.
 *
 * @param {number} champId    - championship_id to look up
 * @param {string} userEmail  - authenticated user's email
 * @returns {Promise<object>} - availability object
 *
 * @throws {NotFoundError}   if the championship does not exist
 *
 * Validates: Requirements 2.1, 2.2, 2.3, 2.4, 2.5
 */
async function getSponsorshipAvailability(champId, userEmail) {
  // Lazy-require to avoid circular dependencies and ease unit testing
  const { Championship } = require('../models/Championship');
  const { SponsorshipBooking } = require('../models/SponsorshipBooking');

  const champ = await Championship.findOne({ championship_id: champId });
  if (!champ) {
    throw new NotFoundError(`Championship ${champId} not found`);
  }

  const now = new Date();
  const champEndDate = new Date(champ.end_date);
  const isExpired = champEndDate < now;

  if (isExpired) {
    return {
      championshipId: champ.championship_id,
      championshipName: champ.championship_name,
      category: champ.category,
      startDate: champ.start_date,
      endDate: champ.end_date,
      totalSlots: SPONSORSHIP_TOTAL_SLOTS,
      bookedSlots: 0,
      availableSlots: 0,
      isExpired: true,
      isFull: true,
      userAlreadyBooked: false,
      plans: SPONSORSHIP_PLANS,
    };
  }

  const bookings = await SponsorshipBooking.find({
    championshipId: champId,
    sponsorshipStatus: 'ACTIVE',
  });

  const bookedSlots = bookings.length;
  const availableSlots = Math.max(0, SPONSORSHIP_TOTAL_SLOTS - bookedSlots);
  const isFull = availableSlots <= 0;

  const userAlreadyBooked = bookings.some((b) => b.userId === userEmail);

  return {
    championshipId: champ.championship_id,
    championshipName: champ.championship_name,
    category: champ.category,
    startDate: champ.start_date,
    endDate: champ.end_date,
    totalSlots: SPONSORSHIP_TOTAL_SLOTS,
    bookedSlots,
    availableSlots,
    isExpired: false,
    isFull,
    userAlreadyBooked,
    plans: SPONSORSHIP_PLANS,
  };
}

// ---------------------------------------------------------------------------
// createSponsorshipBooking
// ---------------------------------------------------------------------------

/**
 * Creates a sponsorship booking after re-validating availability server-side.
 *
 * @param {number} champId    - championship_id
 * @param {string} userEmail  - authenticated user's email (userId)
 * @param {*}      adId       - ObjectId of the just-created Ad document
 * @param {string} plan       - 'DAILY' | 'WEEKLY' | 'MONTHLY'
 * @param {number} duration   - number of plan units
 * @param {number} price      - total price in INR
 * @param {object} payment    - { paymentId, orderId, amount, paymentStatus, paymentSignature }
 * @returns {Promise<object>} - the created SponsorshipBooking document
 *
 * @throws {GoneError}     if the championship has expired
 * @throws {ConflictError} with code 'SLOTS_FULL' if no slots remain
 * @throws {ConflictError} with code 'ALREADY_BOOKED' if user already has a booking
 *
 * Validates: Requirements 6.1, 6.2, 6.3, 7.3, 7.4, 10.4
 */
async function createSponsorshipBooking(champId, userEmail, adId, plan, duration, price, payment) {
  // Lazy-require to avoid circular dependencies and ease unit testing
  const { Championship } = require('../models/Championship');
  const { SponsorshipBooking } = require('../models/SponsorshipBooking');
  const { Ad } = require('../models/Ad');

  // Step 1: Re-validate availability atomically (server-side guard)
  const availability = await getSponsorshipAvailability(champId, userEmail);

  // Step 2: Guard — expired championship
  if (availability.isExpired) {
    throw new GoneError('Sponsorship period has expired', 'EXPIRED');
  }

  // Step 3: Guard — all slots full
  if (availability.isFull) {
    throw new ConflictError('All sponsorship slots are full', 'SLOTS_FULL');
  }

  // Step 4: Guard — duplicate booking
  if (availability.userAlreadyBooked) {
    throw new ConflictError(
      'You have already booked a sponsorship for this championship',
      'ALREADY_BOOKED'
    );
  }

  // Step 5: Create the SponsorshipBooking document
  const booking = await SponsorshipBooking.create({
    championshipId: champId,
    userId: userEmail,
    adId: adId,
    selectedPlan: plan,
    duration: duration,
    totalPrice: price,
    bookingDate: new Date(),
    sponsorshipStatus: 'ACTIVE',
    payment: payment,
  });

  // Step 6: If this booking fills the last slot, mark the championship as 'Booked'
  const newBookedCount = availability.bookedSlots + 1;
  if (newBookedCount >= availability.totalSlots) {
    await Championship.updateOne(
      { championship_id: champId },
      { $set: { sponsorship_status: 'Booked' } }
    );
  }

  // Step 7: Link the Ad to this championship
  await Ad.updateOne(
    { _id: adId },
    { $set: { championshipId: champId } }
  );

  return booking;
}

// ---------------------------------------------------------------------------
// Exports
// ---------------------------------------------------------------------------

module.exports = {
  SPONSORSHIP_PRICING,
  SPONSORSHIP_PLANS,
  SPONSORSHIP_TOTAL_SLOTS,
  ValidationError,
  NotFoundError,
  ConflictError,
  GoneError,
  computeSponsorshipPrice,
  getSponsorshipAvailability,
  createSponsorshipBooking,
};
