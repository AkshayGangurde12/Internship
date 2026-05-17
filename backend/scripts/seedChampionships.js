/**
 * Seed script — populates the `championships` MongoDB collection.
 * Run once: node backend/scripts/seedChampionships.js
 */
require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });

const { connectMongo } = require('../db/mongoose');
const { Championship } = require('../models/Championship');

const seedData = [
  {
    championship_id: 1,
    championship_name: 'KG Coding Championship 2025',
    category: 'Coding',
    start_date: '2025-10-01',
    end_date: '2025-10-10',
    sponsorship_status: 'Not Booked',
  },
  {
    championship_id: 2,
    championship_name: 'KG Robotics League 2025',
    category: 'Robotics',
    start_date: '2025-11-05',
    end_date: '2025-11-15',
    sponsorship_status: 'Booked',
  },
  {
    championship_id: 3,
    championship_name: 'KG Data Science Cup 2025',
    category: 'Data Science',
    start_date: '2025-12-01',
    end_date: '2025-12-08',
    sponsorship_status: 'Not Booked',
  },
  {
    championship_id: 4,
    championship_name: 'KG Web Dev Hackathon 2026',
    category: 'Web Development',
    start_date: '2026-01-15',
    end_date: '2026-01-17',
    sponsorship_status: 'Not Booked',
  },
  {
    championship_id: 5,
    championship_name: 'KG AI & ML Summit 2026',
    category: 'Artificial Intelligence',
    start_date: '2026-03-10',
    end_date: '2026-03-20',
    sponsorship_status: 'Booked',
  },
];

(async () => {
  try {
    await connectMongo();
    console.log('✅ MongoDB connected');

    // Clear existing data and re-insert
    await Championship.deleteMany({});
    await Championship.insertMany(seedData);
    console.log(`✅ Seeded ${seedData.length} championships into MongoDB`);
  } catch (err) {
    console.error('❌ Seed failed:', err.message || err);
    process.exit(1);
  } finally {
    process.exit(0);
  }
})();
