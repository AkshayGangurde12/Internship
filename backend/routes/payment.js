const express = require('express');
const router = express.Router();

// Simple JWT auth middleware (same pattern as ads.js)
const requireAuth = (req, res, next) => {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, message: 'Missing Bearer token' });
  }
  try {
    const jwt = require('jsonwebtoken');
    const token = auth.slice('Bearer '.length);
    const secret = process.env.JWT_SECRET || 'dev_secret_change_me';
    req.user = jwt.verify(token, secret);
    return next();
  } catch {
    return res.status(401).json({ success: false, message: 'Invalid/expired token' });
  }
};

const PRICING = {
  DAILY:   { unitPrice: 100 },
  WEEKLY:  { unitPrice: 600 },
  MONTHLY: { unitPrice: 2000 },
};

// POST /api/payment/create-order
// Demo mode: returns a fake order object instantly — no Razorpay call.
router.post('/create-order', requireAuth, async (req, res) => {
  try {
    const { amount, currency = 'INR', receipt } = req.body;

    if (!amount || typeof amount !== 'number' || amount <= 0) {
      return res.status(400).json({ success: false, message: 'amount (positive number, in paise) is required' });
    }

    // Generate a fake order that mimics the Razorpay order shape
    const demoOrder = {
      id:       `demo_order_${Date.now()}`,
      amount:   Math.round(amount),
      currency,
      receipt:  receipt || `rcpt_${Date.now()}`,
      status:   'created',
    };

    console.log('✅ [DEMO] Order created:', demoOrder.id, `₹${demoOrder.amount / 100}`);
    return res.json({ success: true, order: demoOrder });
  } catch (err) {
    console.error('❌ create-order error:', err);
    return res.status(500).json({ success: false, message: err.message || 'Failed to create order' });
  }
});

const VALID_BANNER_POSITIONS = [
  'header-banner',
  'header-left',
  'header-right',
  'content-left',
  'content-right',
  'sidebar-left',
  'sidebar-right',
  'footer-banner',
];

// POST /api/payment/verify
// Demo mode: skips signature check, creates the Ad directly.
router.post('/verify', requireAuth, async (req, res) => {
  try {
    const {
      demo_order_id,
      demo_payment_id,
      // Ad fields
      title,
      brandName,
      championshipId,
      url,
      description,
      subscriptionType,
      durationValue,
      startDate,
      creativeImageDataUrl,
      bannerPosition,
      // Sponsorship fields
      selectedPlan,
      selectedDuration,
    } = req.body;

    if (!demo_order_id || !demo_payment_id) {
      return res.status(400).json({ success: false, message: 'Missing demo payment fields' });
    }

    // Validate title (required, non-empty string)
    if (!title || typeof title !== 'string' || !title.trim()) {
      return res.status(400).json({ success: false, message: 'title is required' });
    }

    // Validate brandName (required, non-empty string)
    if (!brandName || typeof brandName !== 'string' || !brandName.trim()) {
      return res.status(400).json({ success: false, message: 'brandName is required' });
    }

    // Validate championshipId (optional, but must be a number if provided)
    if (championshipId !== undefined && championshipId !== null) {
      const champIdNum = Number(championshipId);
      if (Number.isNaN(champIdNum)) {
        return res.status(400).json({ success: false, message: 'championshipId must be a number' });
      }
    }

    const { Ad } = require('../models/Ad');

    const durationNum = Number(durationValue);
    const plan = PRICING[subscriptionType];

    if (!plan) {
      return res.status(400).json({ success: false, message: 'Invalid subscriptionType' });
    }

    if (!url) {
      return res.status(400).json({ success: false, message: 'url is required' });
    }

    const start = new Date(startDate);
    if (Number.isNaN(start.getTime())) {
      return res.status(400).json({ success: false, message: 'startDate must be a valid date' });
    }

    // Compute end date server-side (do not trust client-supplied values)
    let end = new Date(start);
    if (subscriptionType === 'DAILY')        end.setDate(end.getDate() + durationNum);
    else if (subscriptionType === 'WEEKLY')  end.setDate(end.getDate() + durationNum * 7);
    else if (subscriptionType === 'MONTHLY') end.setMonth(end.getMonth() + durationNum);

    // Compute totalPrice server-side (do not trust client-supplied values)
    const totalPrice = plan.unitPrice * durationNum;

    // Validate bannerPosition (optional, but must be one of the 8 canonical values if provided)
    const bp = req.body.bannerPosition ?? null;
    if (bp !== null && !VALID_BANNER_POSITIONS.includes(bp)) {
      return res.status(400).json({ success: false, message: `Invalid bannerPosition: "${bp}"` });
    }

    // Determine adStatus: 'Pending' for sponsorship ads (championshipId present), 'ACTIVE' for regular ads
    const resolvedChampionshipId =
      championshipId !== undefined && championshipId !== null ? Number(championshipId) : null;
    const adStatus = resolvedChampionshipId !== null ? 'Pending' : 'ACTIVE';

    const ad = await Ad.create({
      ownerEmail: req.user.email,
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
      bannerPosition: bp,
      creativeImageDataUrl: creativeImageDataUrl || null,
      payment: {
        paymentId:        demo_payment_id,
        orderId:          demo_order_id,
        amount:           totalPrice * 100,
        paymentStatus:    'SUCCESS',
        paymentSignature: 'demo_signature',
      },
    });

    console.log('✅ [DEMO] Ad created:', ad._id, 'for', req.user.email, '| adStatus:', adStatus);

    // If this is a sponsorship booking, create the SponsorshipBooking record
    if (resolvedChampionshipId !== null && req.body.selectedPlan) {
      try {
        const { createSponsorshipBooking, GoneError, ConflictError } = require('../services/sponsorshipService');

        const booking = await createSponsorshipBooking(
          resolvedChampionshipId,
          req.user.email,
          ad._id,
          req.body.selectedPlan,
          Number(req.body.selectedDuration || durationNum),
          totalPrice,
          {
            paymentId: demo_payment_id,
            orderId: demo_order_id,
            amount: totalPrice * 100,
            paymentStatus: 'SUCCESS',
            paymentSignature: 'demo_signature',
          }
        );

        console.log('✅ [DEMO] Sponsorship booking created:', booking._id);
        return res.status(201).json({ success: true, ad, booking });
      } catch (bookingErr) {
        // If booking fails, still return the ad but with a warning
        console.error('⚠️ Sponsorship booking failed after ad creation:', bookingErr.message);
        return res.status(201).json({
          success: true,
          ad,
          bookingError: bookingErr.message,
          bookingCode: bookingErr.code || null,
        });
      }
    }

    return res.status(201).json({ success: true, ad });
  } catch (err) {
    console.error('❌ verify error:', err);
    return res.status(500).json({ success: false, message: err.message || 'Payment verification failed' });
  }
});

module.exports = router;
