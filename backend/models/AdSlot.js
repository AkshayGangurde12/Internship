const { mongoose } = require('../db/mongoose');

const AdSlotSchema = new mongoose.Schema(
  {
    slotId: {
      type: String,
      enum: [
        // Legacy (4)
        'header', 'sidebar', 'content', 'footer',
        // New banner positions (8)
        'header-banner', 'header-left', 'header-right',
        'content-left', 'content-right',
        'sidebar-left', 'sidebar-right',
        'footer-banner',
      ],
      required: true,
    },
    championshipId: {
      type: Number,
      required: true,
      index: true,
    },
    adId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Ad',
      default: null,
    },
    isBooked: {
      type: Boolean,
      default: false,
      index: true,
    },
    bookedBy: {
      type: String,
      default: null,
    },
    bookedAt: {
      type: Date,
      default: null,
    },
    releasedAt: {
      type: Date,
      default: null,
    },
  },
  { collection: 'ad_slots' }
);

// Compound unique index: one slot per championship
AdSlotSchema.index({ slotId: 1, championshipId: 1 }, { unique: true });

module.exports = {
  AdSlot: mongoose.model('AdSlot', AdSlotSchema),
};
