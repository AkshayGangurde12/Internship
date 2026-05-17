const axios = require('axios');

const EXTERNAL_API_URL = 'https://kgamify.in/championshipmaker/apis/get_category.php';

/**
 * Fetches championship data from the external kGamify API
 * and maps it to the shape expected by the frontend.
 *
 * External fields:
 *   champ_id, champ_name, category_name, start_date, end_date, start_time, end_time
 *
 * Mapped to:
 *   championship_id, championship_name, category, start_date, end_date, sponsorship_status
 */
const fetchChampionships = async () => {
  const response = await axios.get(EXTERNAL_API_URL, { timeout: 10000 });

  const body = response.data;

  // Validate the external API response shape
  if (!body || body.status !== 200 || !Array.isArray(body.data)) {
    throw new Error(
      `Unexpected response from external API: status=${body?.status}, message=${body?.message}`
    );
  }

  // Map external fields → frontend-expected fields
  const championships = body.data.map((item) => ({
    championship_id:   Number(item.champ_id),
    championship_name: item.champ_name,
    category:          item.category_name,
    start_date:        item.start_date,
    end_date:          item.end_date,
    sponsorship_status: 'Not Booked', // external API does not expose sponsorship status
  }));

  return championships;
};

module.exports = { fetchChampionships };
