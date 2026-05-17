const express = require('express');

const { Ad } = require('../models/Ad');
const { AdSlot } = require('../models/AdSlot');
const router = express.Router();

const ALL_SLOT_IDS = [
  // Legacy (4)
  'header', 'sidebar', 'content', 'footer',
  // New banner positions (8)
  'header-banner', 'header-left', 'header-right',
  'content-left', 'content-right',
  'sidebar-left', 'sidebar-right',
  'footer-banner',
];
const SLOT_LABELS = {
  header:          'Header Banner',
  sidebar:         'Sidebar',
  content:         'Content Area',
  footer:          'Footer Banner',
  'header-banner': 'Header Banner',
  'header-left':   'Header Left',
  'header-right':  'Header Right',
  'content-left':  'Content Left',
  'content-right': 'Content Right',
  'sidebar-left':  'Sidebar Left',
  'sidebar-right': 'Sidebar Right',
  'footer-banner': 'Footer Banner',
};

// Simple auth middleware: expects Authorization: Bearer <token>
// and token payload contains { email }
const requireAuth = (req, res, next) => {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, message: 'Missing Bearer token' });
  }

  try {
    const jwt = require('jsonwebtoken');
    const token = auth.slice('Bearer '.length);
    const secret = process.env.JWT_SECRET || 'dev_secret_change_me';
    const payload = jwt.verify(token, secret);
    req.user = payload;
    return next();
  } catch (e) {
    return res.status(401).json({ success: false, message: 'Invalid/expired token' });
  }
};

const PRICING = {
  DAILY: { unitPrice: 100, unit: 'DAY', min: 1, max: 30, endsBy: 'DAYS' },
  WEEKLY: { unitPrice: 600, unit: 'WEEK', min: 1, max: 12, endsBy: 'WEEKS' },
  MONTHLY: { unitPrice: 2000, unit: 'MONTH', min: 1, max: 12, endsBy: 'MONTHS' },
};

function addMonths(date, monthsToAdd) {
  const d = new Date(date);
  const year = d.getFullYear();
  const month = d.getMonth();
  const day = d.getDate();

  // Move to target month.
  d.setFullYear(year, month + monthsToAdd, 1);
  const daysInTargetMonth = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(day, daysInTargetMonth));
  return d;
}

function computeEndDate(subscriptionType, startDate, durationValue) {
  const d = new Date(startDate);
  if (Number.isNaN(durationValue) || durationValue <= 0) return null;

  if (subscriptionType === 'DAILY') {
    d.setDate(d.getDate() + durationValue);
    return d;
  }

  if (subscriptionType === 'WEEKLY') {
    d.setDate(d.getDate() + durationValue * 7);
    return d;
  }

  // MONTHLY: calendar month increments
  if (subscriptionType === 'MONTHLY') {
    return addMonths(d, durationValue);
  }

  return null;
}

function computeTotalPrice(subscriptionType, durationValue) {
  const plan = PRICING[subscriptionType];
  if (!plan) return null;
  return plan.unitPrice * durationValue;
}

function overlapExists({ startDate, endDate }) {
  // Basic overlap validation for ACTIVE ads.
  // Overlap rule for intervals: aStart < bEnd && bStart < aEnd
  // We'll check if any active ad overlaps the requested [startDate, endDate].
  return Ad.findOne({
    adStatus: 'ACTIVE',
    $and: [
      { startDate: { $lt: endDate } },
      { endDate: { $gt: startDate } },
    ],
  });
}

// Create an ad (persist) - deprecated for paid flow.
// Ad creation must happen only after successful Razorpay payment.
// Keep this route for backward compatibility; frontend should use /api/payment/verify.
router.post('/', requireAuth, async (req, res) => {
  try {
    const {
      url,
      description,
      subscriptionType,
      durationValue,
      startDate,
      creativeImageDataUrl,
    } = req.body;

    if (!url) {
      return res.status(400).json({ success: false, message: 'url is required' });
    }

    if (!subscriptionType || !PRICING[subscriptionType]) {
      return res.status(400).json({ success: false, message: 'Invalid subscriptionType' });
    }

    const plan = PRICING[subscriptionType];
    const durationNum = Number(durationValue);
    if (!Number.isFinite(durationNum)) {
      return res.status(400).json({ success: false, message: 'durationValue is required' });
    }

    if (durationNum < plan.min || durationNum > plan.max) {
      return res.status(400).json({
        success: false,
        message: `durationValue must be between ${plan.min} and ${plan.max} for ${subscriptionType}`,
      });
    }

    if (!startDate) {
      return res.status(400).json({ success: false, message: 'startDate is required' });
    }

    const start = new Date(startDate);
    if (Number.isNaN(start.getTime())) {
      return res.status(400).json({ success: false, message: 'startDate must be a valid date' });
    }

    const end = computeEndDate(subscriptionType, start, durationNum);
    if (!end || Number.isNaN(end.getTime())) {
      return res.status(400).json({ success: false, message: 'Failed to compute endDate' });
    }

    if (end <= start) {
      return res.status(400).json({ success: false, message: 'endDate must be after startDate' });
    }

    // Validate overlap across ACTIVE ads
    const overlapping = await overlapExists({ startDate: start, endDate: end });
    if (overlapping) {
      return res.status(409).json({
        success: false,
        message: 'Overlapping booking exists for the selected time range. Choose another slot.',
      });
    }

    const totalPrice = computeTotalPrice(subscriptionType, durationNum);
    if (totalPrice == null) {
      return res.status(400).json({ success: false, message: 'Failed to compute totalPrice' });
    }

    const ownerEmail = req.user.email;

    const ad = await Ad.create({
      ownerEmail,
      url,
      description: description || '',

      subscriptionType,
      durationValue: durationNum,
      totalPrice,

      startDate: start,
      endDate: end,
      adStatus: 'ACTIVE',

      creativeImageDataUrl: creativeImageDataUrl || null,
    });

    return res.json({ success: true, ad });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, message: err.message || 'Failed to create ad' });
  }
});

// Fetch ads for the logged-in user
router.get('/', requireAuth, async (req, res) => {
  try {
    const ownerEmail = req.user.email;
    const ads = await Ad.find({ ownerEmail }).sort({ createdAt: -1 });
    return res.json({ success: true, ads });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, message: err.message || 'Failed to fetch ads' });
  }
});

// GET /api/ads/stats — aggregated stats for the logged-in user
router.get('/stats', requireAuth, async (req, res) => {
  try {
    const ownerEmail = req.user.email;
    const ads = await Ad.find({ ownerEmail }).lean();

    const totalAds = ads.length;
    const activeAds = ads.filter(a => a.adStatus === 'ACTIVE').length;
    const totalImpressions = ads.reduce((sum, a) => sum + (a.impressions || 0), 0);
    const totalClicks = ads.reduce((sum, a) => sum + (a.clicks || 0), 0);
    const totalSpend = ads.reduce((sum, a) => sum + (a.totalPrice || 0), 0);
    const avgCTR = totalImpressions > 0
      ? ((totalClicks / totalImpressions) * 100).toFixed(2)
      : '0.00';

    // Per-ad analytics for table
    const adStats = ads.map(a => ({
      _id: a._id,
      title: a.title || '',
      brandName: a.brandName || '',
      championshipId: a.championshipId || null,
      url: a.url,
      description: a.description,
      adStatus: a.adStatus,
      subscriptionType: a.subscriptionType,
      startDate: a.startDate,
      endDate: a.endDate,
      totalPrice: a.totalPrice,
      impressions: a.impressions || 0,
      clicks: a.clicks || 0,
      ctr: (a.impressions || 0) > 0
        ? (((a.clicks || 0) / a.impressions) * 100).toFixed(2) + '%'
        : '0.00%',
    }));

    return res.json({
      success: true,
      stats: {
        totalAds,
        activeAds,
        totalImpressions,
        totalClicks,
        totalSpend,
        avgCTR: avgCTR + '%',
      },
      adStats,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, message: err.message || 'Failed to fetch stats' });
  }
});

// GET /api/ads/my-ads — Fetch all ads owned by the authenticated user
router.get('/my-ads', requireAuth, async (req, res) => {
  try {
    const ads = await Ad.find({ ownerEmail: req.user.email }).sort({ createdAt: -1 }).lean();
    return res.json({ success: true, ads });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, message: err.message || 'Failed to fetch ads' });
  }
});

// GET /api/ads/slots/:champId — Return four-slot availability for a championship
router.get('/slots/:champId', requireAuth, async (req, res) => {
  try {
    const champId = Number(req.params.champId);

    if (Number.isNaN(champId)) {
      return res.status(400).json({ success: false, message: 'champId must be a valid number' });
    }

    const existingSlots = await AdSlot.find({ championshipId: champId }).lean();

    // Index existing slots by slotId for O(1) lookup
    const slotMap = {};
    for (const slot of existingSlots) {
      slotMap[slot.slotId] = slot;
    }

    // Build the four-slot response, filling in defaults for missing slots
    const slots = ALL_SLOT_IDS.map((slotId) => {
      const existing = slotMap[slotId];
      if (existing) {
        return {
          slotId,
          label: SLOT_LABELS[slotId],
          isBooked: existing.isBooked,
          isAvailable: !existing.isBooked,
          bookedBy: existing.bookedBy || null,
        };
      }
      // Slot not yet in DB — treat as available
      return {
        slotId,
        label: SLOT_LABELS[slotId],
        isBooked: false,
        isAvailable: true,
        bookedBy: null,
      };
    });

    return res.status(200).json({ success: true, slots });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, message: err.message || 'Failed to fetch slot availability' });
  }
});

// PATCH /api/ads/:adId/status — Update the adStatus of an ad
router.patch('/:adId/status', requireAuth, async (req, res) => {
  try {
    const { adStatus } = req.body;

    const validStatuses = ['Pending', 'Approved', 'Rejected', 'Active', 'Completed', 'ACTIVE', 'INACTIVE'];
    if (!adStatus || !validStatuses.includes(adStatus)) {
      return res.status(400).json({ success: false, message: 'Invalid adStatus value' });
    }

    const ad = await Ad.findById(req.params.adId);
    if (!ad) {
      return res.status(404).json({ success: false, message: 'Ad not found' });
    }

    if (ad.adStatus === 'Rejected') {
      return res.status(400).json({ success: false, message: 'Cannot update status of a rejected ad' });
    }

    ad.adStatus = adStatus;
    await ad.save();

    return res.status(200).json({ success: true, ad });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, message: err.message || 'Failed to update ad status' });
  }
});

// GET /api/ads/championship-ads/:champId — Public endpoint, no auth required
// Returns ads for a given championship (excludes Rejected ads)
router.get('/championship-ads/:champId', async (req, res) => {
  try {
    const champId = Number(req.params.champId);

    if (Number.isNaN(champId)) {
      return res.status(400).json({ success: false, message: 'champId must be a valid number' });
    }

    const ads = await Ad.find(
      { championshipId: champId, adStatus: { $ne: 'Rejected' } },
      '_id title brandName url description creativeImageDataUrl adStatus impressions clicks'
    ).lean();

    return res.status(200).json({ success: true, ads });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, message: err.message || 'Failed to fetch championship ads' });
  }
});

// PUT /api/ads/:id — Update mutable fields of an ad (owner only)
// Allowlist: title, brandName, url, description, adStatus
// adStatus restricted to ACTIVE and INACTIVE for sponsor-initiated updates
router.put('/:id', requireAuth, async (req, res) => {
  try {
    const ad = await Ad.findById(req.params.id);

    if (!ad) {
      return res.status(404).json({ success: false, message: 'Ad not found' });
    }

    if (ad.ownerEmail !== req.user.email) {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }

    // Validate adStatus if provided — only ACTIVE and INACTIVE are allowed via this endpoint
    if (req.body.adStatus !== undefined) {
      const allowedStatuses = ['ACTIVE', 'INACTIVE'];
      if (!allowedStatuses.includes(req.body.adStatus)) {
        return res.status(400).json({
          success: false,
          message: `adStatus must be one of: ${allowedStatuses.join(', ')}`,
        });
      }
    }

    // Apply explicit allowlist — immutable fields (ownerEmail, championshipId, slotId, payment, createdAt) are never touched
    const MUTABLE_FIELDS = ['title', 'brandName', 'url', 'description', 'adStatus'];
    for (const field of MUTABLE_FIELDS) {
      if (req.body[field] !== undefined) {
        ad[field] = req.body[field];
      }
    }

    await ad.save();

    return res.status(200).json({ success: true, ad });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, message: err.message || 'Failed to update ad' });
  }
});

// DELETE /api/ads/:id — Delete an ad (owner only) and release its slot if booked
router.delete('/:id', requireAuth, async (req, res) => {
  try {
    const ad = await Ad.findById(req.params.id);

    if (!ad) {
      return res.status(404).json({ success: false, message: 'Ad not found' });
    }

    if (ad.ownerEmail !== req.user.email) {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }

    // Release the slot if this ad had one booked
    if (ad.slotId && ad.championshipId) {
      await AdSlot.updateOne(
        { slotId: ad.slotId, championshipId: ad.championshipId },
        { $set: { isBooked: false, adId: null, releasedAt: new Date() } }
      );
    }

    await Ad.findByIdAndDelete(req.params.id);

    return res.status(200).json({ success: true, message: 'Ad deleted' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, message: err.message || 'Failed to delete ad' });
  }
});

// GET /api/ads/:id — Get a single ad by ID (owner only)
// WILDCARD ROUTE — must be placed AFTER all specific named routes
// (after /my-ads, /stats, /slots/:champId, /championship-ads/:champId)
router.get('/:id', requireAuth, async (req, res) => {
  try {
    const ad = await Ad.findById(req.params.id);

    if (!ad) {
      return res.status(404).json({ success: false, message: 'Ad not found' });
    }

    if (ad.ownerEmail !== req.user.email) {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }

    return res.status(200).json({ success: true, ad });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, message: err.message || 'Failed to fetch ad' });
  }
});

module.exports = router;


