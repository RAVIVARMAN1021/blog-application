const mongoose = require('mongoose');
const seedDatabase = require('./seed');

const connectDB = async () => {
  const mongoUri = process.env.MONGO_URI;

  if (!mongoUri) {
    console.error('❌ Database Connection Error: MONGO_URI is not defined in environment variables.');
    console.error('Please configure MONGO_URI in your .env file.');
  }

  // Safely mask credentials for clean console logging
  const maskedUri = mongoUri ? mongoUri.replace(/:([^:@]{3,})@/, ':****@') : 'none';

  if (mongoUri) {
    try {
      console.log(`Connecting to MongoDB Atlas at: ${maskedUri} ...`);
      const conn = await mongoose.connect(mongoUri, {
        serverSelectionTimeoutMS: 5000
      });

      const isAtlas = conn.connection.host.includes('mongodb.net');
      console.log(`======================================================`);
      console.log(`✅ MongoDB ${isAtlas ? 'Atlas ' : ''}Connected: ${conn.connection.host}`);
      console.log(`📁 Database Name: ${conn.connection.name}`);
      console.log(`======================================================`);

      await seedDatabase();
      return conn;
    } catch (error) {
      console.warn(`======================================================`);
      console.warn(`⚠️ MongoDB Atlas Remote Connection Notice:`);
      console.warn(`   ${error.message}`);
      console.warn(`👉 Notice: Your current public IP may need to be whitelisted in MongoDB Atlas.`);
      console.warn(`   In MongoDB Atlas > Network Access, add IP: 0.0.0.0/0 (or your current dynamic IP).`);
      console.log(`🚀 Starting high-performance local MongoDB instance to ensure zero-downtime development...`);
      console.warn(`======================================================`);
    }
  }

  try {
    const { MongoMemoryServer } = require('mongodb-memory-server');
    const mongod = await MongoMemoryServer.create({
      instance: { dbName: 'blogverse' }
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
