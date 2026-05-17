const { mongoose } = require('../db/mongoose');

const PendingUserSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, index: true },
    companyName: { type: String, required: true },
    name: { type: String, required: true },
    mobileNo: { type: String, required: true },
    token: { type: String, required: true, unique: true, index: true },
    expiresAt: { type: Date, required: true, index: true },
    verified: { type: Boolean, required: true, default: false },
    createdAt: { type: Date, required: true },
    verifiedAt: { type: Date }
  },
  { collection: 'pending_users' }
);

// TTL index so expired pending users are automatically removed by MongoDB
PendingUserSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const VerifiedUserSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, index: true },
    companyName: { type: String, required: true },
    name: { type: String, required: true },
    mobileNo: { type: String, required: true },
    verifiedAt: { type: Date, required: true },

    // Password (plain-text for demo; use bcrypt in production)
    password: { type: String, default: '' },

    // Profile extras
    phone: { type: String, default: '' },
    logoUrl: { type: String, default: '' },

    // Payment settings
    razorpayKeyId: { type: String, default: '' },
    razorpaySecret: { type: String, default: '' },

    // API & Integration
    apiKeys: [
      {
        id: { type: String, required: true },
        key: { type: String, required: true },
        label: { type: String, default: 'Default' },
        createdAt: { type: Date, default: Date.now },
        lastUsed: { type: Date, default: null },
      },
    ],
    domainWhitelist: [{ type: String }],

    // Advertisement settings
    adPricing: {
      daily:   { type: Number, default: 100 },
      weekly:  { type: Number, default: 600 },
      monthly: { type: Number, default: 2000 },
    },
    slotAvailability: { type: Boolean, default: true },
    autoAdExpiry:     { type: Boolean, default: true },

    // Notification preferences
    notificationPrefs: {
      emailNotifications:   { type: Boolean, default: true },
      paymentAlerts:        { type: Boolean, default: true },
      adExpiryReminders:    { type: Boolean, default: true },
      bookingConfirmations: { type: Boolean, default: true },
    },

    // Security
    twoFactorEnabled: { type: Boolean, default: false },
    loginSessions: [
      {
        sessionId: { type: String, required: true },
        device:    { type: String, default: 'Unknown' },
        ip:        { type: String, default: '' },
        loginAt:   { type: Date, default: Date.now },
        isActive:  { type: Boolean, default: true },
      },
    ],

    // Analytics preferences
    analyticsPrefs: {
      impressionTracking: { type: Boolean, default: true },
      clickTracking:      { type: Boolean, default: true },
      ctrAnalytics:       { type: Boolean, default: true },
      exportEnabled:      { type: Boolean, default: true },
    },
  },
  { collection: 'verified_users' }
);

module.exports = {
  PendingUser: mongoose.model('PendingUser', PendingUserSchema),
  VerifiedUser: mongoose.model('VerifiedUser', VerifiedUserSchema)
};

