const { mongoose } = require('../db/mongoose');

const AdSchema = new mongoose.Schema(
  {
    ownerEmail: { type: String, required: true, index: true },
    title: { type: String, required: false, default: '' },
    brandName: { type: String, required: false, default: '' },
    url: { type: String, required: true },
    description: { type: String, default: '' },

    // Subscription fields
    subscriptionType: {
      type: String,
      enum: ['DAILY', 'WEEKLY', 'MONTHLY'],
      required: true,
      index: true,
    },

    // Duration value in units depending on subscriptionType:
    // DAILY: days
    // WEEKLY: weeks
    // MONTHLY: months
    durationValue: { type: Number, required: true },

    totalPrice: { type: Number, required: true },

    startDate: { type: Date, required: true, index: true },
    endDate: { type: Date, required: true, index: true },

    // Championship link (null for non-sponsorship ads)
    championshipId: { type: Number, default: null, index: true },

    // Slot position for sponsorship ads (null for non-sponsorship ads)
    slotId: {
      type: String,
      enum: ['header', 'sidebar', 'content', 'footer', null],
      default: null,
      index: true,
    },

    // Banner position for the expanded 8-zone placement model (null for legacy ads)
    bannerPosition: {
      type: String,
      enum: [
        'header-banner', 'header-left', 'header-right',
        'content-left', 'content-right',
        'sidebar-left', 'sidebar-right',
        'footer-banner',
        null,
      ],
      default: null,
      index: true,
    },

    // ACTIVE/INACTIVE for legacy ads; Pending/Approved/Rejected/Active/Completed/Expired for sponsorship ads
    adStatus: {
      type: String,
      enum: ['ACTIVE', 'INACTIVE', 'Pending', 'Approved', 'Rejected', 'Active', 'Completed', 'Expired'],
      default: 'ACTIVE',
      index: true,
    },

    // Store the uploaded image as a data URL (base64) so we don't need file hosting.
    creativeImageDataUrl: { type: String, default: null },

    // Payment details (filled only after successful payment)
    payment: {
      paymentId: { type: String, default: null },
      orderId: { type: String, default: null },
      amount: { type: Number, default: null },
      paymentStatus: { type: String, enum: ['SUCCESS', 'FAILED'], default: 'SUCCESS' },
      paymentSignature: { type: String, default: null },
    },

    impressions: { type: Number, default: 0 },
    clicks: { type: Number, default: 0 },

    createdAt: { type: Date, default: Date.now },
  },
  { collection: 'ads' }
);

// Compound index to support championship-ads query (GET /api/championship-ads/:champId)
AdSchema.index({ championshipId: 1, adStatus: 1 });

module.exports = {
  Ad: mongoose.model('Ad', AdSchema),
};


