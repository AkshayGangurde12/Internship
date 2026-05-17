const { mongoose } = require('../db/mongoose');

const SponsorshipBookingSchema = new mongoose.Schema(
  {
    championshipId: { type: Number, required: true, index: true },

    // ownerEmail — matches Ad.ownerEmail
    userId: { type: String, required: true },

    // Reference to the Ad created as part of this booking
    adId: { type: mongoose.Schema.Types.ObjectId, ref: 'Ad', default: null },

    selectedPlan: {
      type: String,
      enum: ['DAILY', 'WEEKLY', 'MONTHLY'],
      required: true,
    },

    // Duration in units of the selected plan (days / weeks / months)
    duration: { type: Number, required: true },

    totalPrice: { type: Number, required: true },

    bookingDate: { type: Date, default: Date.now },

    sponsorshipStatus: {
      type: String,
      enum: ['ACTIVE', 'CANCELLED', 'EXPIRED'],
      default: 'ACTIVE',
    },

    // Championship date range for this sponsorship
    sponsorshipStart: { type: Date, default: null },
    sponsorshipEnd: { type: Date, default: null },

    payment: {
      paymentId: { type: String, default: null },
      orderId: { type: String, default: null },
      amount: { type: Number, default: null },
      paymentStatus: {
        type: String,
        enum: ['SUCCESS', 'FAILED'],
        default: 'SUCCESS',
      },
      paymentSignature: { type: String, default: null },
    },
  },
  { collection: 'sponsorship_bookings' }
);

// Compound index for slot-count queries (used in availability checks)
SponsorshipBookingSchema.index({ championshipId: 1, sponsorshipStatus: 1 });

// Index for duplicate-booking checks per user
SponsorshipBookingSchema.index({ userId: 1 });

module.exports = {
  SponsorshipBooking: mongoose.model('SponsorshipBooking', SponsorshipBookingSchema),
};
