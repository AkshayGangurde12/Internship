const mongoose = require('mongoose');

const connectMongo = async () => {
  // .env in this project uses DB_CONNECTION_STRING
  const mongoUri = process.env.MONGODB_URI || process.env.DB_CONNECTION_STRING;


  if (!mongoUri) {
    throw new Error('MONGODB_URI is not set in environment');
  }

  // Avoid recompiling models in dev with hot reload
  mongoose.set('strictQuery', true);

  const conn = await mongoose.connect(mongoUri, {
    // These options are safe across Mongoose versions
    autoIndex: true
  });

  return conn;
};

module.exports = {
  mongoose,
  connectMongo
};

