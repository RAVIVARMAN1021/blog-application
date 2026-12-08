const mongoose = require('mongoose');
const seedDatabase = require('./seed');

const connectDB = async () => {
  const mongoUri = process.env.MONGO_URI;
  const isProduction = process.env.NODE_ENV === 'production';

  if (!mongoUri) {
    console.error('❌ Database Connection Error: MONGO_URI is not defined in environment variables.');
    console.error('Please configure MONGO_URI in your .env file or hosting environment settings.');
    if (isProduction) {
      process.exit(1);
    }
  }

  // Safely mask credentials for clean console logging
  const maskedUri = mongoUri ? mongoUri.replace(/:([^:@]{3,})@/, ':****@') : 'none';

  if (mongoUri) {
    try {
      console.log(`Connecting to MongoDB Atlas at: ${maskedUri} ...`);
      const conn = await mongoose.connect(mongoUri, {
        serverSelectionTimeoutMS: 8000
      });

      const isAtlas = conn.connection.host.includes('mongodb.net');
      console.log(`======================================================`);
      console.log(`✅ MongoDB ${isAtlas ? 'Atlas ' : ''}Connected: ${conn.connection.host}`);
      console.log(`📁 Database Name: ${conn.connection.name}`);
      console.log(`======================================================`);

      await seedDatabase();
      return conn;
    } catch (error) {
      console.error(`======================================================`);
      console.error(`❌ MongoDB Connection Error: ${error.message}`);
      console.error(`👉 Notice: Ensure your MongoDB Atlas Network Access allows your server IP (or 0.0.0.0/0 for cloud hosting).`);
      console.error(`======================================================`);

      if (isProduction) {
        console.error('❌ Fatal: Cannot start production server without a valid MongoDB connection.');
        process.exit(1);
      }

      console.log(`🚀 Starting local embedded MongoDB instance for development fallback...`);
    }
  }

  try {
    const { MongoMemoryServer } = require('mongodb-memory-server');
    const mongod = await MongoMemoryServer.create({
      instance: { dbName: 'blogverse', launchTimeout: 60000 }
    });
    const inMemoryUri = mongod.getUri();
    const conn = await mongoose.connect(inMemoryUri);

    console.log(`======================================================`);
    console.log(`✅ Embedded MongoDB Engine Connected: ${inMemoryUri}`);
    console.log(`📁 Database Name: blogverse`);
    console.log(`======================================================`);

    await seedDatabase();
    return conn;
  } catch (inMemErr) {
    console.error(`❌ Fatal Database Connection Error: ${inMemErr.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;
