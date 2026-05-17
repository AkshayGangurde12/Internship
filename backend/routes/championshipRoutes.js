const express = require('express');
const router = express.Router();
const { getChampionships, getChampionshipTimeline } = require('../controllers/championshipController');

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

// GET /api/championships
router.get('/championships', getChampionships);

// GET /api/championships/:id/timeline
router.get('/championships/:id/timeline', requireAuth, getChampionshipTimeline);

module.exports = router;
