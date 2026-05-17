const { mongoose } = require('../db/mongoose');

const ChampionshipSchema = new mongoose.Schema(
  {
    championship_id: { type: Number, required: true, unique: true, index: true },
    championship_name: { type: String, required: true },
    category: { type: String, required: true },
    start_date: { type: String, required: true },
    end_date: { type: String, required: true },
    sponsorship_status: {
      type: String,
      enum: ['Booked', 'Not Booked'],
      default: 'Not Booked',
    },
    sponsorship_start_date: { type: String, default: null },
    sponsorship_end_date: { type: String, default: null },
  },
  { collection: 'championships' }
);

module.exports = {
  Championship: mongoose.model('Championship', ChampionshipSchema),
};
