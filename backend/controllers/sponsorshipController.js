const { Ad } = require('../models/Ad');
const {
  getSponsorshipAvailability,
  createSponsorshipBooking,
  NotFoundError,
  ConflictError,
  GoneError,
} = require('../services/sponsorshipService');

// ---------------------------------------------------------------------------
// GET /api/sponsorships/:champId
// ---------------------------------------------------------------------------

/**
 * Returns real-time slot availability and pricing plans for a championship.
 *
 * Auth: Bearer token required (enforced by route middleware)
 *
 * Responses:
 *   200 { success: true, data: availability }
 *   400 { success: false, message }   — invalid champId
 *   404 { success: false, message }   — championship not found
 *   409 { success: false, message, code: 'ALREADY_BOOKED' }
 *   410 { success: false, message, code: 'EXPIRED' }
 *   423 { success: false, message, code: 'SLOTS_FULL' }
 *   500 { success: false, message }
 *
 * Validates: Requirements 2.1–2.7
 */
async function getAvailability(req, res) {
  const champId = Number(req.params.champId);
  if (Number.isNaN(champId)) {
    return res.status(400).json({ success: false, message: 'champId must be a number' });
  }

  try {
    const availability = await getSponsorshipAvailability(champId, req.user.email);

    // Map service-level flags to the appropriate HTTP status codes
    if (availability.isExpired) {
      return res.status(410).json({
        success: false,
        message: 'Sponsorship period has expired',
        code: 'EXPIRED',
        data: availability,
      });
    }

    if (availability.userAlreadyBooked) {
      return res.status(409).json({
        success: false,
        message: 'You have already booked a sponsorship for this championship',
        code: 'ALREADY_BOOKED',
        data: availability,
      });
    }

    if (availability.isFull) {
      return res.status(423).json({
        success: false,
        message: 'All sponsorship slots are full',
        code: 'SLOTS_FULL',
        data: availability,
      });
    }

    return res.status(200).json({ success: true, data: availability });
  } catch (err) {
    if (err instanceof NotFoundError) {
      return res.status(404).json({ success: false, message: err.message });
    }
    console.error('getAvailability error:', err);
    return res.status(500).json({ success: false, message: err.message || 'Internal server error' });
  }
}

// ---------------------------------------------------------------------------
// POST /api/sponsorships/book
// ---------------------------------------------------------------------------

/**
 * Creates a sponsorship booking after payment verification.
 * Called from the payment verify route (or directly by the client after payment).
 *
 * Auth: Bearer token required (enforced by route middleware)
 *
 * Body: { championshipId, adId, selectedPlan, duration, totalPrice, payment }
 *
 * Responses:
 *   201 { success: true, booking }
 *   400 { success: false, message }   — missing required fields
 *   404 { success: false, message }   — championship not found
 *   409 { success: false, message, code: 'ALREADY_BOOKED' | 'SLOTS_FULL' }
 *   410 { success: false, message, code: 'EXPIRED' }
 *   500 { success: false, message }
 *
 * Validates: Requirements 6.1–6.3, 7.1–7.2
 */
async function bookSponsorship(req, res) {
  const { championshipId, adId, selectedPlan, duration, totalPrice, payment } = req.body;

  // 1. Validate required fields
  if (
    championshipId === undefined || championshipId === null ||
    adId === undefined || adId === null ||
    !selectedPlan ||
    duration === undefined || duration === null ||
    totalPrice === undefined || totalPrice === null ||
    !payment
  ) {
    return res.status(400).json({
      success: false,
      message: 'championshipId, adId, selectedPlan, duration, totalPrice, and payment are required',
    });
  }

  const champId = Number(championshipId);
  if (Number.isNaN(champId)) {
    return res.status(400).json({ success: false, message: 'championshipId must be a number' });
  }

  try {
    const booking = await createSponsorshipBooking(
      champId,
      req.user.email,
      adId,
      selectedPlan,
      Number(duration),
      Number(totalPrice),
      payment
    );

    return res.status(201).json({ success: true, booking });
  } catch (err) {
    if (err instanceof GoneError) {
      return res.status(410).json({ success: false, message: err.message, code: err.code || 'EXPIRED' });
    }
    if (err instanceof ConflictError) {
      return res.status(409).json({ success: false, message: err.message, code: err.code });
    }
    if (err instanceof NotFoundError) {
      return res.status(404).json({ success: false, message: err.message });
    }
    console.error('bookSponsorship error:', err);
    return res.status(500).json({ success: false, message: err.message || 'Internal server error' });
  }
}

// ---------------------------------------------------------------------------
// GET /api/championship-ads/:champId
// ---------------------------------------------------------------------------

/**
 * Returns all non-rejected ads linked to a championship.
 * Used by the sidebar / dashboard to display active sponsor ads.
 *
 * Auth: None required (public endpoint)
 *
 * Responses:
 *   200 { success: true, ads }   — empty array when no ads found
 *   400 { success: false, message }   — invalid champId
 *   500 { success: false, message }
 *
 * Validates: Requirements 7.1–7.5, 9.1–9.2
 */
async function getChampionshipAds(req, res) {
  const champId = Number(req.params.champId);
  if (Number.isNaN(champId)) {
    return res.status(400).json({ success: false, message: 'champId must be a number' });
  }

  try {
    const ads = await Ad.find(
      { championshipId: champId, adStatus: { $ne: 'Rejected' } },
      '_id title brandName url description creativeImageDataUrl adStatus impressions clicks'
    ).lean();

    return res.status(200).json({ success: true, ads });
  } catch (err) {
    console.error('getChampionshipAds error:', err);
    return res.status(500).json({ success: false, message: err.message || 'Internal server error' });
  }
}

// ---------------------------------------------------------------------------
// POST /api/sponsorships/check-availability  (existing handler — kept as-is)
// ---------------------------------------------------------------------------

/**
 * POST /api/sponsorships/check-availability
 *
 * Body: { championshipId, startDate, endDate }
 *
 * Returns:
 *   200 { available: true }
 *   200 { available: false, conflicts: [{ startDate, endDate, adStatus, ownerEmail }] }
 *   400 { success: false, message: '...' }
 */
async function checkAvailability(req, res) {
  try {
    const { championshipId, startDate, endDate } = req.body;

    // 1. Presence validation
    if (
      championshipId === undefined ||
      championshipId === null ||
      championshipId === '' ||
      startDate === undefined ||
      startDate === null ||
      startDate === '' ||
      endDate === undefined ||
      endDate === null ||
      endDate === ''
    ) {
      return res.status(400).json({
        success: false,
        message: 'championshipId, startDate, and endDate are required',
      });
    }

    // 2. Validate championshipId is a finite number
    const champIdNum = Number(championshipId);
    if (!Number.isFinite(champIdNum)) {
      return res.status(400).json({
        success: false,
        message: 'championshipId, startDate, and endDate are required',
      });
    }

    // 3. Parse and validate dates
    const proposedStart = new Date(startDate);
    const proposedEnd = new Date(endDate);

    if (Number.isNaN(proposedStart.getTime()) || Number.isNaN(proposedEnd.getTime())) {
      return res.status(400).json({
        success: false,
        message: 'Invalid date format',
      });
    }

    // 4. Validate date order
    if (proposedStart >= proposedEnd) {
      return res.status(400).json({
        success: false,
        message: 'startDate must be before endDate',
      });
    }

    // 5. Query for overlapping, non-expired, active-status ads
    const now = new Date();

    const conflictingAds = await Ad.find({
      championshipId: champIdNum,
      adStatus: { $in: ['Pending', 'Approved', 'Active'] },
      endDate: { $gte: now },       // not expired
      startDate: { $lt: proposedEnd },  // overlap rule: existingStart < proposedEnd
      endDate: { $gt: proposedStart },  // overlap rule: existingEnd > proposedStart
    }).select('startDate endDate adStatus ownerEmail').lean();

    // 6. Return result
    if (conflictingAds.length === 0) {
      return res.status(200).json({ available: true });
    }

    const conflicts = conflictingAds.map(ad => ({
      startDate: ad.startDate,
      endDate: ad.endDate,
      adStatus: ad.adStatus,
      ownerEmail: ad.ownerEmail,
    }));

    return res.status(200).json({ available: false, conflicts });
  } catch (err) {
    console.error('checkAvailability error:', err);
    return res.status(500).json({
      success: false,
      message: err.message || 'Internal server error',
    });
  }
}

module.exports = { checkAvailability, getAvailability, bookSponsorship, getChampionshipAds };
