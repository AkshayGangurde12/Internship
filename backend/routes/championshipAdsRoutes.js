const express = require('express');
const router = express.Router();
const { getChampionshipAds } = require('../controllers/sponsorshipController');

// GET /api/championship-ads/:champId — public endpoint, no auth required
router.get('/:champId', getChampionshipAds);

module.exports = router;
