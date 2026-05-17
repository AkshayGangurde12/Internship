'use strict';

/**
 * Unit tests for computeSponsorshipPrice
 *
 * Validates: Requirements 3.3, 10.7
 */

const {
  computeSponsorshipPrice,
  SPONSORSHIP_PRICING,
  ValidationError,
} = require('../services/sponsorshipService');

describe('computeSponsorshipPrice', () => {
  // -------------------------------------------------------------------------
  // Valid inputs — correct price returned
  // -------------------------------------------------------------------------

  describe('valid plan and duration', () => {
    test('DAILY: min duration (1 day) → 100', () => {
      expect(computeSponsorshipPrice('DAILY', 1)).toBe(100);
    });

    test('DAILY: max duration (30 days) → 3000', () => {
      expect(computeSponsorshipPrice('DAILY', 30)).toBe(3000);
    });

    test('DAILY: mid-range (15 days) → 1500', () => {
      expect(computeSponsorshipPrice('DAILY', 15)).toBe(1500);
    });

    test('WEEKLY: min duration (1 week) → 500', () => {
      expect(computeSponsorshipPrice('WEEKLY', 1)).toBe(500);
    });

    test('WEEKLY: max duration (12 weeks) → 6000', () => {
      expect(computeSponsorshipPrice('WEEKLY', 12)).toBe(6000);
    });

    test('WEEKLY: mid-range (6 weeks) → 3000', () => {
      expect(computeSponsorshipPrice('WEEKLY', 6)).toBe(3000);
    });

    test('MONTHLY: min duration (1 month) → 1500', () => {
      expect(computeSponsorshipPrice('MONTHLY', 1)).toBe(1500);
    });

    test('MONTHLY: max duration (3 months) → 4500', () => {
      expect(computeSponsorshipPrice('MONTHLY', 3)).toBe(4500);
    });

    test('MONTHLY: mid-range (2 months) → 3000', () => {
      expect(computeSponsorshipPrice('MONTHLY', 2)).toBe(3000);
    });

    test('result equals unitPrice * duration for all plans', () => {
      for (const [plan, config] of Object.entries(SPONSORSHIP_PRICING)) {
        for (let d = config.min; d <= config.max; d++) {
          expect(computeSponsorshipPrice(plan, d)).toBe(config.unitPrice * d);
        }
      }
    });
  });

  // -------------------------------------------------------------------------
  // Invalid plan
  // -------------------------------------------------------------------------

  describe('invalid plan', () => {
    test('throws ValidationError for unknown plan string', () => {
      expect(() => computeSponsorshipPrice('HOURLY', 5)).toThrow(ValidationError);
    });

    test('throws ValidationError for empty string plan', () => {
      expect(() => computeSponsorshipPrice('', 5)).toThrow(ValidationError);
    });

    test('throws ValidationError for null plan', () => {
      expect(() => computeSponsorshipPrice(null, 5)).toThrow(ValidationError);
    });

    test('throws ValidationError for undefined plan', () => {
      expect(() => computeSponsorshipPrice(undefined, 5)).toThrow(ValidationError);
    });

    test('throws ValidationError for lowercase plan name', () => {
      expect(() => computeSponsorshipPrice('daily', 5)).toThrow(ValidationError);
    });

    test('error message mentions the invalid plan name', () => {
      expect(() => computeSponsorshipPrice('BOGUS', 5)).toThrow(/BOGUS/);
    });
  });

  // -------------------------------------------------------------------------
  // Out-of-range duration
  // -------------------------------------------------------------------------

  describe('out-of-range duration', () => {
    test('DAILY: duration 0 throws ValidationError', () => {
      expect(() => computeSponsorshipPrice('DAILY', 0)).toThrow(ValidationError);
    });

    test('DAILY: duration 31 throws ValidationError', () => {
      expect(() => computeSponsorshipPrice('DAILY', 31)).toThrow(ValidationError);
    });

    test('DAILY: negative duration throws ValidationError', () => {
      expect(() => computeSponsorshipPrice('DAILY', -1)).toThrow(ValidationError);
    });

    test('WEEKLY: duration 0 throws ValidationError', () => {
      expect(() => computeSponsorshipPrice('WEEKLY', 0)).toThrow(ValidationError);
    });

    test('WEEKLY: duration 13 throws ValidationError', () => {
      expect(() => computeSponsorshipPrice('WEEKLY', 13)).toThrow(ValidationError);
    });

    test('MONTHLY: duration 0 throws ValidationError', () => {
      expect(() => computeSponsorshipPrice('MONTHLY', 0)).toThrow(ValidationError);
    });

    test('MONTHLY: duration 4 throws ValidationError', () => {
      expect(() => computeSponsorshipPrice('MONTHLY', 4)).toThrow(ValidationError);
    });

    test('non-finite duration (Infinity) throws ValidationError', () => {
      expect(() => computeSponsorshipPrice('DAILY', Infinity)).toThrow(ValidationError);
    });

    test('NaN duration throws ValidationError', () => {
      expect(() => computeSponsorshipPrice('DAILY', NaN)).toThrow(ValidationError);
    });

    test('error message mentions the allowed range', () => {
      expect(() => computeSponsorshipPrice('DAILY', 99)).toThrow(/1.{1,5}30/);
    });
  });
});

// =============================================================================
// getSponsorshipAvailability — unit tests
// Validates: Requirements 2.1, 2.2, 2.3, 2.4, 2.5, 6.3
// =============================================================================

const {
  getSponsorshipAvailability,
  SPONSORSHIP_PLANS,
  SPONSORSHIP_TOTAL_SLOTS,
  NotFoundError,
} = require('../services/sponsorshipService');

// ---------------------------------------------------------------------------
// Helpers — lightweight in-memory fakes (no real DB connection needed)
// ---------------------------------------------------------------------------

/**
 * Build a fake Championship document.
 * @param {Partial<{championship_id, championship_name, category, start_date, end_date}>} overrides
 */
function makeChamp(overrides = {}) {
  const futureDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10); // YYYY-MM-DD, 30 days from now

  return {
    championship_id:   42,
    championship_name: 'Test Championship',
    category:          'Chess',
    start_date:        '2025-01-01',
    end_date:          futureDate,
    ...overrides,
  };
}

/**
 * Build a fake SponsorshipBooking document.
 */
function makeBooking(userId = 'user@example.com', championshipId = 42) {
  return { userId, championshipId, sponsorshipStatus: 'ACTIVE' };
}

/**
 * Wire up module-level mocks for Championship and SponsorshipBooking.
 * Returns cleanup function.
 *
 * Uses Jest's module registry to intercept lazy require() calls inside
 * getSponsorshipAvailability.
 */
function mockModels({ champ, bookings }) {
  // Jest uses its own module registry; we must use jest.mock or manually
  // set the mock on the already-loaded module instances.
  const champModule   = require('../models/Championship');
  const bookingModule = require('../models/SponsorshipBooking');

  // Save originals
  const origFindOne    = champModule.Championship.findOne;
  const origFind       = bookingModule.SponsorshipBooking.find;

  // Install mocks
  champModule.Championship.findOne   = jest.fn().mockResolvedValue(champ);
  bookingModule.SponsorshipBooking.find = jest.fn().mockResolvedValue(bookings);

  return function cleanup() {
    champModule.Championship.findOne      = origFindOne;
    bookingModule.SponsorshipBooking.find = origFind;
  };
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('getSponsorshipAvailability', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  // -------------------------------------------------------------------------
  // Championship not found
  // -------------------------------------------------------------------------

  describe('championship not found', () => {
    test('throws NotFoundError when championship does not exist', async () => {
      const cleanup = mockModels({ champ: null, bookings: [] });
      try {
        await expect(getSponsorshipAvailability(999, 'user@example.com'))
          .rejects.toThrow(NotFoundError);
      } finally {
        cleanup();
      }
    });

    test('NotFoundError message mentions the champId', async () => {
      const cleanup = mockModels({ champ: null, bookings: [] });
      try {
        await expect(getSponsorshipAvailability(999, 'user@example.com'))
          .rejects.toThrow(/999/);
      } finally {
        cleanup();
      }
    });
  });

  // -------------------------------------------------------------------------
  // Expired championship
  // -------------------------------------------------------------------------

  describe('expired championship', () => {
    test('returns isExpired: true when end_date is in the past', async () => {
      const pastDate = new Date(Date.now() - 24 * 60 * 60 * 1000)
        .toISOString()
        .slice(0, 10);
      const cleanup = mockModels({ champ: makeChamp({ end_date: pastDate }), bookings: [] });
      try {
        const result = await getSponsorshipAvailability(42, 'user@example.com');
        expect(result.isExpired).toBe(true);
      } finally {
        cleanup();
      }
    });

    test('returns availableSlots: 0 when expired', async () => {
      const pastDate = new Date(Date.now() - 24 * 60 * 60 * 1000)
        .toISOString()
        .slice(0, 10);
      const cleanup = mockModels({ champ: makeChamp({ end_date: pastDate }), bookings: [] });
      try {
        const result = await getSponsorshipAvailability(42, 'user@example.com');
        expect(result.availableSlots).toBe(0);
      } finally {
        cleanup();
      }
    });

    test('returns isFull: true when expired', async () => {
      const pastDate = new Date(Date.now() - 24 * 60 * 60 * 1000)
        .toISOString()
        .slice(0, 10);
      const cleanup = mockModels({ champ: makeChamp({ end_date: pastDate }), bookings: [] });
      try {
        const result = await getSponsorshipAvailability(42, 'user@example.com');
        expect(result.isFull).toBe(true);
      } finally {
        cleanup();
      }
    });

    test('returns userAlreadyBooked: false when expired (no DB query needed)', async () => {
      const pastDate = new Date(Date.now() - 24 * 60 * 60 * 1000)
        .toISOString()
        .slice(0, 10);
      const cleanup = mockModels({ champ: makeChamp({ end_date: pastDate }), bookings: [] });
      try {
        const result = await getSponsorshipAvailability(42, 'user@example.com');
        expect(result.userAlreadyBooked).toBe(false);
      } finally {
        cleanup();
      }
    });

    test('includes plans array even when expired', async () => {
      const pastDate = new Date(Date.now() - 24 * 60 * 60 * 1000)
        .toISOString()
        .slice(0, 10);
      const cleanup = mockModels({ champ: makeChamp({ end_date: pastDate }), bookings: [] });
      try {
        const result = await getSponsorshipAvailability(42, 'user@example.com');
        expect(result.plans).toEqual(SPONSORSHIP_PLANS);
      } finally {
        cleanup();
      }
    });
  });

  // -------------------------------------------------------------------------
  // Slot availability computation
  // -------------------------------------------------------------------------

  describe('slot availability computation', () => {
    test('availableSlots = totalSlots when no bookings exist', async () => {
      const cleanup = mockModels({ champ: makeChamp(), bookings: [] });
      try {
        const result = await getSponsorshipAvailability(42, 'user@example.com');
        expect(result.availableSlots).toBe(SPONSORSHIP_TOTAL_SLOTS);
        expect(result.bookedSlots).toBe(0);
        expect(result.totalSlots).toBe(SPONSORSHIP_TOTAL_SLOTS);
      } finally {
        cleanup();
      }
    });

    test('availableSlots decreases by 1 for each active booking', async () => {
      const bookings = [makeBooking('a@x.com'), makeBooking('b@x.com')];
      const cleanup = mockModels({ champ: makeChamp(), bookings });
      try {
        const result = await getSponsorshipAvailability(42, 'other@x.com');
        expect(result.bookedSlots).toBe(2);
        expect(result.availableSlots).toBe(SPONSORSHIP_TOTAL_SLOTS - 2);
      } finally {
        cleanup();
      }
    });

    test('isFull is true when bookedSlots equals totalSlots', async () => {
      const bookings = Array.from({ length: SPONSORSHIP_TOTAL_SLOTS }, (_, i) =>
        makeBooking(`user${i}@x.com`)
      );
      const cleanup = mockModels({ champ: makeChamp(), bookings });
      try {
        const result = await getSponsorshipAvailability(42, 'other@x.com');
        expect(result.isFull).toBe(true);
        expect(result.availableSlots).toBe(0);
      } finally {
        cleanup();
      }
    });

    test('isFull is false when slots remain', async () => {
      const cleanup = mockModels({ champ: makeChamp(), bookings: [makeBooking()] });
      try {
        const result = await getSponsorshipAvailability(42, 'other@x.com');
        expect(result.isFull).toBe(false);
      } finally {
        cleanup();
      }
    });

    test('availableSlots is never negative (clamped to 0)', async () => {
      // Simulate more bookings than total slots (edge case)
      const bookings = Array.from({ length: SPONSORSHIP_TOTAL_SLOTS + 2 }, (_, i) =>
        makeBooking(`user${i}@x.com`)
      );
      const cleanup = mockModels({ champ: makeChamp(), bookings });
      try {
        const result = await getSponsorshipAvailability(42, 'other@x.com');
        expect(result.availableSlots).toBeGreaterThanOrEqual(0);
      } finally {
        cleanup();
      }
    });
  });

  // -------------------------------------------------------------------------
  // userAlreadyBooked
  // -------------------------------------------------------------------------

  describe('userAlreadyBooked', () => {
    test('userAlreadyBooked is true when user has an active booking', async () => {
      const cleanup = mockModels({
        champ: makeChamp(),
        bookings: [makeBooking('me@example.com')],
      });
      try {
        const result = await getSponsorshipAvailability(42, 'me@example.com');
        expect(result.userAlreadyBooked).toBe(true);
      } finally {
        cleanup();
      }
    });

    test('userAlreadyBooked is false when user has no active booking', async () => {
      const cleanup = mockModels({
        champ: makeChamp(),
        bookings: [makeBooking('someone-else@example.com')],
      });
      try {
        const result = await getSponsorshipAvailability(42, 'me@example.com');
        expect(result.userAlreadyBooked).toBe(false);
      } finally {
        cleanup();
      }
    });

    test('userAlreadyBooked is false when there are no bookings at all', async () => {
      const cleanup = mockModels({ champ: makeChamp(), bookings: [] });
      try {
        const result = await getSponsorshipAvailability(42, 'me@example.com');
        expect(result.userAlreadyBooked).toBe(false);
      } finally {
        cleanup();
      }
    });
  });

  // -------------------------------------------------------------------------
  // Response shape
  // -------------------------------------------------------------------------

  describe('response shape', () => {
    test('returns all required fields', async () => {
      const cleanup = mockModels({ champ: makeChamp(), bookings: [] });
      try {
        const result = await getSponsorshipAvailability(42, 'user@example.com');
        const requiredFields = [
          'championshipId', 'championshipName', 'category',
          'startDate', 'endDate', 'totalSlots', 'bookedSlots',
          'availableSlots', 'isExpired', 'isFull', 'userAlreadyBooked', 'plans',
        ];
        for (const field of requiredFields) {
          expect(result).toHaveProperty(field);
        }
      } finally {
        cleanup();
      }
    });

    test('plans array contains DAILY, WEEKLY, and MONTHLY entries', async () => {
      const cleanup = mockModels({ champ: makeChamp(), bookings: [] });
      try {
        const result = await getSponsorshipAvailability(42, 'user@example.com');
        const planIds = result.plans.map((p) => p.id);
        expect(planIds).toContain('DAILY');
        expect(planIds).toContain('WEEKLY');
        expect(planIds).toContain('MONTHLY');
      } finally {
        cleanup();
      }
    });

    test('each plan has required fields: id, label, unitPrice, unitLabel, minDuration, maxDuration', async () => {
      const cleanup = mockModels({ champ: makeChamp(), bookings: [] });
      try {
        const result = await getSponsorshipAvailability(42, 'user@example.com');
        for (const plan of result.plans) {
          expect(plan).toHaveProperty('id');
          expect(plan).toHaveProperty('label');
          expect(plan).toHaveProperty('unitPrice');
          expect(plan).toHaveProperty('unitLabel');
          expect(plan).toHaveProperty('minDuration');
          expect(plan).toHaveProperty('maxDuration');
        }
      } finally {
        cleanup();
      }
    });

    test('championshipId in response matches the queried champId', async () => {
      const cleanup = mockModels({ champ: makeChamp({ championship_id: 42 }), bookings: [] });
      try {
        const result = await getSponsorshipAvailability(42, 'user@example.com');
        expect(result.championshipId).toBe(42);
      } finally {
        cleanup();
      }
    });

    test('isExpired is false for a future championship', async () => {
      const cleanup = mockModels({ champ: makeChamp(), bookings: [] });
      try {
        const result = await getSponsorshipAvailability(42, 'user@example.com');
        expect(result.isExpired).toBe(false);
      } finally {
        cleanup();
      }
    });
  });
});
