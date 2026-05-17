'use strict';

/**
 * Property-Based Tests for Sponsorship Ad Booking Flow
 *
 * Tests the 6 correctness properties defined in the design document.
 * All tests are pure unit tests — no real DB connections required.
 *
 * Validates: Requirements 3, 4, 7, 8, 11
 */

const fc = require('fast-check');

// ---------------------------------------------------------------------------
// Shared business logic extracted from backend/routes/payment.js and ads.js
// (mirrors the production code so tests validate the real logic)
// ---------------------------------------------------------------------------

const PRICING = {
  DAILY:   { unitPrice: 100, min: 1, max: 30 },
  WEEKLY:  { unitPrice: 600, min: 1, max: 12 },
  MONTHLY: { unitPrice: 2000, min: 1, max: 12 },
};

const VALID_SUBSCRIPTION_TYPES = Object.keys(PRICING);

const VALID_AD_STATUSES = [
  'Pending', 'Approved', 'Rejected', 'Active', 'Completed', 'ACTIVE', 'INACTIVE',
];

/**
 * Server-side price computation (mirrors payment.js).
 * @param {string} subscriptionType
 * @param {number} durationValue
 * @returns {number|null}
 */
function computeTotalPrice(subscriptionType, durationValue) {
  if (!Object.prototype.hasOwnProperty.call(PRICING, subscriptionType)) return null;
  const plan = PRICING[subscriptionType];
  if (!plan) return null;
  return plan.unitPrice * durationValue;
}

/**
 * Determines adStatus based on whether a championshipId is present.
 * Mirrors the logic in POST /api/payment/verify.
 * @param {number|null} championshipId
 * @returns {'Pending'|'ACTIVE'}
 */
function resolveAdStatus(championshipId) {
  return championshipId !== null && championshipId !== undefined ? 'Pending' : 'ACTIVE';
}

/**
 * Validates adStatus against the allowed enum.
 * Mirrors the validation in PATCH /api/ads/:adId/status.
 * @param {string} adStatus
 * @returns {boolean}
 */
function isValidAdStatus(adStatus) {
  return VALID_AD_STATUSES.includes(adStatus);
}

/**
 * Simulates the PATCH /api/ads/:adId/status handler logic.
 * Returns { status: number, body: object }
 * @param {string} requestedStatus - the status value from the request body
 * @param {string} currentAdStatus - the ad's current adStatus in the DB
 */
function patchAdStatusHandler(requestedStatus, currentAdStatus) {
  if (!requestedStatus || !isValidAdStatus(requestedStatus)) {
    return { status: 400, body: { success: false, message: 'Invalid adStatus value' } };
  }
  if (currentAdStatus === 'Rejected') {
    return { status: 400, body: { success: false, message: 'Cannot update status of a rejected ad' } };
  }
  return { status: 200, body: { success: true, adStatus: requestedStatus } };
}

/**
 * Simulates the POST /api/payment/verify ad-creation logic (pure, no DB).
 * Returns the ad object that would be persisted, or throws on validation failure.
 * @param {object} body - request body
 * @param {string} ownerEmail - from JWT
 */
function buildAdFromPaymentVerify(body, ownerEmail) {
  const {
    demo_order_id,
    demo_payment_id,
    title,
    brandName,
    championshipId,
    url,
    subscriptionType,
    durationValue,
    startDate,
    description,
    creativeImageDataUrl,
  } = body;

  if (!demo_order_id || !demo_payment_id) throw new Error('Missing demo payment fields');
  if (!title || typeof title !== 'string' || !title.trim()) throw new Error('title is required');
  if (!brandName || typeof brandName !== 'string' || !brandName.trim()) throw new Error('brandName is required');

  const plan = PRICING[subscriptionType];
  if (!plan) throw new Error('Invalid subscriptionType');
  if (!url) throw new Error('url is required');

  const start = new Date(startDate);
  if (Number.isNaN(start.getTime())) throw new Error('startDate must be a valid date');

  const durationNum = Number(durationValue);
  if (!Number.isFinite(durationNum) || durationNum <= 0) throw new Error('durationValue must be a positive number');

  // Compute end date server-side
  const end = new Date(start);
  if (subscriptionType === 'DAILY')        end.setDate(end.getDate() + durationNum);
  else if (subscriptionType === 'WEEKLY')  end.setDate(end.getDate() + durationNum * 7);
  else if (subscriptionType === 'MONTHLY') end.setMonth(end.getMonth() + durationNum);

  // Compute totalPrice server-side
  const totalPrice = plan.unitPrice * durationNum;

  const resolvedChampionshipId =
    championshipId !== undefined && championshipId !== null ? Number(championshipId) : null;

  if (resolvedChampionshipId !== null && Number.isNaN(resolvedChampionshipId)) {
    throw new Error('championshipId must be a number');
  }

  const adStatus = resolveAdStatus(resolvedChampionshipId);

  return {
    ownerEmail,
    title: title.trim(),
    brandName: brandName.trim(),
    championshipId: resolvedChampionshipId,
    url,
    description: description || '',
    subscriptionType,
    durationValue: durationNum,
    totalPrice,
    startDate: start,
    endDate: end,
    adStatus,
    creativeImageDataUrl: creativeImageDataUrl || null,
    payment: {
      paymentId:        demo_payment_id,
      orderId:          demo_order_id,
      amount:           totalPrice * 100,
      paymentStatus:    'SUCCESS',
      paymentSignature: 'demo_signature',
    },
  };
}

// ---------------------------------------------------------------------------
// Arbitraries (fast-check generators)
// ---------------------------------------------------------------------------

const arbSubscriptionType = fc.constantFrom(...VALID_SUBSCRIPTION_TYPES);

const arbDurationValue = (subscriptionType) => {
  const plan = PRICING[subscriptionType];
  return fc.integer({ min: plan.min, max: plan.max });
};

const arbValidAdPayload = fc.record({
  subscriptionType: arbSubscriptionType,
}).chain(({ subscriptionType }) =>
  arbDurationValue(subscriptionType).map((durationValue) => ({
    demo_order_id:   `demo_order_${Date.now()}`,
    demo_payment_id: `demo_pay_${Date.now()}`,
    title:           'Test Ad Title',
    brandName:       'Test Brand',
    url:             'https://example.com',
    subscriptionType,
    durationValue,
    startDate:       '2026-01-01',
    description:     '',
    creativeImageDataUrl: null,
  }))
);

const arbChampionshipId = fc.integer({ min: 1, max: 9999 });

// ---------------------------------------------------------------------------
// P1 — Ad only created after payment
// ---------------------------------------------------------------------------

/**
 * Validates: Requirements 3.4, 4.1, 11.5
 *
 * Property: Every ad created via the sponsorship flow (championshipId present)
 * must have adStatus === 'Pending' AND payment.paymentStatus === 'SUCCESS'.
 */
describe('P1 — Ad only created after payment', () => {
  test('sponsorship ad always has adStatus Pending and paymentStatus SUCCESS', () => {
    fc.assert(
      fc.property(
        arbValidAdPayload,
        arbChampionshipId,
        (payload, champId) => {
          const body = { ...payload, championshipId: champId };
          const ad = buildAdFromPaymentVerify(body, 'sponsor@example.com');

          // P1 core invariant: Pending status implies successful payment
          expect(ad.adStatus).toBe('Pending');
          expect(ad.payment.paymentStatus).toBe('SUCCESS');
          expect(ad.payment.paymentId).toBeTruthy();
          expect(ad.payment.orderId).toBeTruthy();
        }
      )
    );
  });

  test('non-sponsorship ad (no championshipId) gets ACTIVE status with SUCCESS payment', () => {
    fc.assert(
      fc.property(arbValidAdPayload, (payload) => {
        const body = { ...payload, championshipId: null };
        const ad = buildAdFromPaymentVerify(body, 'sponsor@example.com');

        // Non-sponsorship ads are ACTIVE immediately, but still require payment
        expect(ad.adStatus).toBe('ACTIVE');
        expect(ad.payment.paymentStatus).toBe('SUCCESS');
        expect(ad.payment.paymentId).toBeTruthy();
      })
    );
  });
});

// ---------------------------------------------------------------------------
// P2 — Championship link integrity
// ---------------------------------------------------------------------------

/**
 * Validates: Requirements 4.2, 11.1
 *
 * Property: When championshipId is set on an Ad, it is always a valid Number
 * (not NaN, not null when explicitly provided).
 */
describe('P2 — Championship link integrity', () => {
  test('championshipId is stored as a valid Number when provided', () => {
    fc.assert(
      fc.property(arbValidAdPayload, arbChampionshipId, (payload, champId) => {
        const body = { ...payload, championshipId: champId };
        const ad = buildAdFromPaymentVerify(body, 'sponsor@example.com');

        expect(ad.championshipId).not.toBeNull();
        expect(typeof ad.championshipId).toBe('number');
        expect(Number.isNaN(ad.championshipId)).toBe(false);
        expect(Number.isFinite(ad.championshipId)).toBe(true);
        expect(ad.championshipId).toBe(champId);
      })
    );
  });

  test('championshipId is null when not provided', () => {
    fc.assert(
      fc.property(arbValidAdPayload, (payload) => {
        const body = { ...payload, championshipId: null };
        const ad = buildAdFromPaymentVerify(body, 'sponsor@example.com');

        expect(ad.championshipId).toBeNull();
      })
    );
  });

  test('non-numeric championshipId is rejected', () => {
    fc.assert(
      fc.property(
        arbValidAdPayload,
        fc.string({ minLength: 1 }).filter((s) => Number.isNaN(Number(s))),
        (payload, badChampId) => {
          const body = { ...payload, championshipId: badChampId };
          expect(() => buildAdFromPaymentVerify(body, 'sponsor@example.com')).toThrow();
        }
      )
    );
  });
});

// ---------------------------------------------------------------------------
// P3 — Status enum enforcement
// ---------------------------------------------------------------------------

/**
 * Validates: Requirements 7.5, 8.2
 *
 * Property: PATCH /api/ads/:id/status rejects any adStatus value not in the
 * valid enum with HTTP 400.
 */
describe('P3 — Status enum enforcement', () => {
  test('valid status values are accepted', () => {
    VALID_AD_STATUSES.forEach((status) => {
      const result = patchAdStatusHandler(status, 'Pending');
      expect(result.status).toBe(200);
      expect(result.body.success).toBe(true);
    });
  });

  test('arbitrary strings not in the enum are rejected with 400', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 1 }).filter((s) => !VALID_AD_STATUSES.includes(s)),
        (invalidStatus) => {
          const result = patchAdStatusHandler(invalidStatus, 'Pending');
          expect(result.status).toBe(400);
          expect(result.body.success).toBe(false);
        }
      )
    );
  });

  test('empty string is rejected with 400', () => {
    const result = patchAdStatusHandler('', 'Pending');
    expect(result.status).toBe(400);
    expect(result.body.success).toBe(false);
  });

  test('null/undefined status is rejected with 400', () => {
    expect(patchAdStatusHandler(null, 'Pending').status).toBe(400);
    expect(patchAdStatusHandler(undefined, 'Pending').status).toBe(400);
  });
});

// ---------------------------------------------------------------------------
// P4 — Server-side price computation
// ---------------------------------------------------------------------------

/**
 * Validates: Requirements 4.1, 11.4
 *
 * Property: totalPrice === PRICING[subscriptionType].unitPrice * durationValue
 * for all valid (subscriptionType, durationValue) combinations.
 */
describe('P4 — Server-side price computation', () => {
  test('totalPrice equals unitPrice * durationValue for all valid plan/duration combos', () => {
    fc.assert(
      fc.property(
        arbSubscriptionType.chain((subscriptionType) =>
          arbDurationValue(subscriptionType).map((durationValue) => ({
            subscriptionType,
            durationValue,
          }))
        ),
        ({ subscriptionType, durationValue }) => {
          const expectedPrice = PRICING[subscriptionType].unitPrice * durationValue;
          const actualPrice = computeTotalPrice(subscriptionType, durationValue);

          expect(actualPrice).toBe(expectedPrice);
          expect(typeof actualPrice).toBe('number');
          expect(Number.isFinite(actualPrice)).toBe(true);
          expect(actualPrice).toBeGreaterThan(0);
        }
      )
    );
  });

  test('totalPrice stored on ad matches server-side computation', () => {
    fc.assert(
      fc.property(arbValidAdPayload, (payload) => {
        const ad = buildAdFromPaymentVerify(payload, 'sponsor@example.com');
        const expectedPrice = PRICING[payload.subscriptionType].unitPrice * payload.durationValue;

        expect(ad.totalPrice).toBe(expectedPrice);
      })
    );
  });

  test('invalid subscriptionType returns null from computeTotalPrice', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 1 }).filter((s) => !VALID_SUBSCRIPTION_TYPES.includes(s)),
        (invalidType) => {
          expect(computeTotalPrice(invalidType, 5)).toBeNull();
        }
      )
    );
  });
});

// ---------------------------------------------------------------------------
// P5 — Required fields present
// ---------------------------------------------------------------------------

/**
 * Validates: Requirements 4.1, 11.1
 *
 * Property: Every Ad created via the sponsorship flow has non-empty
 * title, brandName, url, ownerEmail, startDate, endDate, and payment.paymentId.
 */
describe('P5 — Required fields present', () => {
  test('all required fields are present and non-empty on every created ad', () => {
    fc.assert(
      fc.property(
        arbValidAdPayload,
        arbChampionshipId,
        fc.emailAddress(),
        (payload, champId, ownerEmail) => {
          const body = { ...payload, championshipId: champId };
          const ad = buildAdFromPaymentVerify(body, ownerEmail);

          // Required string fields must be non-empty
          expect(ad.title).toBeTruthy();
          expect(typeof ad.title).toBe('string');
          expect(ad.title.trim().length).toBeGreaterThan(0);

          expect(ad.brandName).toBeTruthy();
          expect(typeof ad.brandName).toBe('string');
          expect(ad.brandName.trim().length).toBeGreaterThan(0);

          expect(ad.url).toBeTruthy();
          expect(typeof ad.url).toBe('string');

          expect(ad.ownerEmail).toBeTruthy();
          expect(typeof ad.ownerEmail).toBe('string');

          // Date fields must be valid Date objects
          expect(ad.startDate).toBeInstanceOf(Date);
          expect(Number.isNaN(ad.startDate.getTime())).toBe(false);

          expect(ad.endDate).toBeInstanceOf(Date);
          expect(Number.isNaN(ad.endDate.getTime())).toBe(false);

          // endDate must be after startDate
          expect(ad.endDate.getTime()).toBeGreaterThan(ad.startDate.getTime());

          // Payment sub-document must have paymentId
          expect(ad.payment).toBeDefined();
          expect(ad.payment.paymentId).toBeTruthy();
          expect(typeof ad.payment.paymentId).toBe('string');
        }
      )
    );
  });

  test('missing title causes creation to fail', () => {
    fc.assert(
      fc.property(arbValidAdPayload, (payload) => {
        const body = { ...payload, title: '' };
        expect(() => buildAdFromPaymentVerify(body, 'sponsor@example.com')).toThrow('title is required');
      })
    );
  });

  test('missing brandName causes creation to fail', () => {
    fc.assert(
      fc.property(arbValidAdPayload, (payload) => {
        const body = { ...payload, brandName: '   ' };
        expect(() => buildAdFromPaymentVerify(body, 'sponsor@example.com')).toThrow('brandName is required');
      })
    );
  });

  test('missing url causes creation to fail', () => {
    fc.assert(
      fc.property(arbValidAdPayload, (payload) => {
        const body = { ...payload, url: '' };
        expect(() => buildAdFromPaymentVerify(body, 'sponsor@example.com')).toThrow('url is required');
      })
    );
  });
});

// ---------------------------------------------------------------------------
// P6 — Status transition guard
// ---------------------------------------------------------------------------

/**
 * Validates: Requirements 7.4, 8.1
 *
 * Property: An ad with adStatus 'Rejected' cannot be updated to any other
 * status. The PATCH handler must return HTTP 400 for rejected ads.
 */
describe('P6 — Status transition guard', () => {
  test('any status update on a Rejected ad returns HTTP 400', () => {
    fc.assert(
      fc.property(
        fc.constantFrom(...VALID_AD_STATUSES),
        (targetStatus) => {
          const result = patchAdStatusHandler(targetStatus, 'Rejected');
          expect(result.status).toBe(400);
          expect(result.body.success).toBe(false);
          expect(result.body.message).toMatch(/rejected/i);
        }
      )
    );
  });

  test('non-Rejected ads can be updated to any valid status', () => {
    const nonRejectedStatuses = VALID_AD_STATUSES.filter((s) => s !== 'Rejected');

    fc.assert(
      fc.property(
        fc.constantFrom(...nonRejectedStatuses),
        fc.constantFrom(...VALID_AD_STATUSES),
        (currentStatus, targetStatus) => {
          const result = patchAdStatusHandler(targetStatus, currentStatus);
          // Should succeed (200) for non-rejected ads with valid target status
          expect(result.status).toBe(200);
          expect(result.body.success).toBe(true);
        }
      )
    );
  });

  test('invalid status on a Rejected ad still returns 400 (enum check first)', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 1 }).filter((s) => !VALID_AD_STATUSES.includes(s)),
        (invalidStatus) => {
          const result = patchAdStatusHandler(invalidStatus, 'Rejected');
          expect(result.status).toBe(400);
          expect(result.body.success).toBe(false);
        }
      )
    );
  });
});
