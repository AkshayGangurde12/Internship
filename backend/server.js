const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// CORS must be registered before all other middleware and routes
// so that preflight OPTIONS requests are handled correctly.
// The cors middleware automatically handles OPTIONS preflight requests.
const corsOptions = {
  origin: 'http://localhost:5173',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
  optionsSuccessStatus: 200, // some browsers (IE11) choke on 204
};
app.use(cors(corsOptions));

app.use(express.json({ limit: '50mb' })); // increased limit for base64 image uploads

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/ads', require('./routes/ads'));
app.use('/api', require('./routes/championshipRoutes')); // GET /api/championships → external API

// Payment routes (Razorpay)
// Make sure the export from ./routes/payment is a function (express Router)
const paymentRoutes = require('./routes/payment');
// Ensure express can mount it
if (typeof paymentRoutes !== 'function' && typeof paymentRoutes !== 'object') {
  console.warn('⚠️ /api/payment routes export is not a Router function/object');
}
app.use('/api/payment', paymentRoutes);
app.use('/api/sponsorships', require('./routes/sponsorships'));

// MongoDB connection (required for persistence)

// NOTE: auth routes will fail if MongoDB is unreachable.
(async () => {
  try {
    const { connectMongo } = require('./db/mongoose');
    await connectMongo();
    console.log('✅ MongoDB connected');

    // Auto-expiry job
    const { Ad } = require('./models/Ad');
    const { AdSlot } = require('./models/AdSlot');

    const intervalMs = Number(process.env.AD_EXPIRY_INTERVAL_MS || 60_000);
    setInterval(async () => {
      try {
        const now = new Date();

        // Find all ads in an active-like state whose end date has passed
        const expiredAds = await Ad.find({
          adStatus: { $in: ['Active', 'ACTIVE', 'Approved'] },
          endDate: { $lte: now },
        }).lean();

        if (expiredAds.length === 0) return;

        // Mark each ad as Expired and release its slot (if any)
        for (const ad of expiredAds) {
          await Ad.updateOne({ _id: ad._id }, { $set: { adStatus: 'Expired' } });

          if (ad.slotId && ad.championshipId) {
            await AdSlot.updateOne(
              { slotId: ad.slotId, championshipId: ad.championshipId },
              { $set: { isBooked: false, adId: null, releasedAt: now } }
            );
          }
        }

        console.log(`⏰ Expired ${expiredAds.length} ad(s) and released their slots`);
      } catch (e) {
        console.error('❌ Failed to run ad expiry job:', e.message || e);
      }
    }, intervalMs);
  } catch (err) {
    console.error('❌ MongoDB connection failed:', err.message || err);
    process.exitCode = 1;
  }
})();


// Test route
app.get('/', (req, res) => {
  res.json({ 
    message: 'kGamify Backend is running!',
    timestamp: new Date().toISOString()
  });
});


// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'OK', service: 'kGamify Backend' });
});

app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📧 Email service ready`);
});