const express = require('express');
const router = express.Router();
const { Championship } = require('../models/Championship');

// GET /api/championships — returns all championships from MongoDB
router.get('/', async (req, res) => {
  try {
    const championships = await Championship.find({}).sort({ championship_id: 1 }).lean();
    return res.status(200).json(championships);
  } catch (err) {
    console.error('❌ Failed to fetch championships:', err.message || err);
    return res.status(500).json({ error: 'Failed to fetch championships' });
  }
});

module.exports = router;
