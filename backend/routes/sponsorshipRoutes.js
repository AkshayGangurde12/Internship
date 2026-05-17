const express = require('express');
const router = express.Router();
const { getAvailability, bookSponsorship, checkAvailability } = require('../controllers/sponsorshipController');

// Inline requireAuth middleware — same pattern as backend/routes/ads.js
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

// GET /api/sponsorships/:champId — slot availability and pricing plans
router.get('/:champId', requireAuth, getAvailability);

// POST /api/sponsorships/book — create a sponsorship booking after payment
router.post('/book', requireAuth, bookSponsorship);

// POST /api/sponsorships/check-availability — check date-range availability (existing route)
router.post('/check-availability', requireAuth, checkAvailability);

module.exports = router;
