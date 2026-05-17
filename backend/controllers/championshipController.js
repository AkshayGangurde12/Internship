const { fetchChampionships } = require('../services/championshipService');
const { Championship } = require('../models/Championship');
const { Ad } = require('../models/Ad');

/**
 * GET /api/championships
 * Returns a clean JSON array of championship objects fetched from the external API.
 */
const getChampionships = async (req, res) => {
  try {
    const championships = await fetchChampionships();

    return res.status(200).json({
      status: 200,
      message: 'Championships fetched successfully',
      data: championships,
    });
  } catch (err) {
    console.error('❌ championshipController.getChampionships error:', err.message || err);

    // Distinguish between upstream API failures and unexpected errors
    const isAxiosError = err.isAxiosError || err.code === 'ECONNABORTED';

    return res.status(502).json({
      status: 502,
      message: isAxiosError
        ? 'Failed to reach the external championships API. Please try again later.'
        : 'An unexpected error occurred while fetching championships.',
      error: err.message || 'Unknown error',
    });
  }
};

/**
 * GET /api/championships/:id/timeline
 * Returns championship details and all booking segments for the visual timeline.
 */
const getChampionshipTimeline = async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isFinite(id)) {
      return res.status(400).json({ success: false, message: 'Invalid championship ID' });
    }

    const championship = await Championship.findOne({ championship_id: id });
    if (!championship) {
      return res.status(404).json({ success: false, message: 'Championship not found' });
    }

    const ads = await Ad.find({
      championshipId: id,
      adStatus: { $in: ['Pending', 'Approved', 'Active'] },
    }).select('startDate endDate adStatus ownerEmail');

    const now = new Date();

    const segments = ads.map((ad) => ({
      startDate: ad.startDate,
      endDate: ad.endDate,
      adStatus: ad.adStatus,
      ownerEmail: ad.ownerEmail,
      isExpired: ad.endDate < now,
    }));

    return res.status(200).json({
      success: true,
      data: {
        championship_name: championship.championship_name,
        category: championship.category,
        start_date: championship.start_date,
        end_date: championship.end_date,
        segments,
      },
    });
  } catch (err) {
    console.error('❌ championshipController.getChampionshipTimeline error:', err.message || err);
    return res.status(500).json({ success: false, message: err.message || 'Failed to fetch timeline' });
  }
};

module.exports = { getChampionships, getChampionshipTimeline };
