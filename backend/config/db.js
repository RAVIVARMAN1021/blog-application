const mongoose = require('mongoose');
const seedDatabase = require('./seed');

/**
 * Normalize a MongoDB connection string read from environment variables.
 * Safely removes accidental outer whitespace, BOM/zero-width characters,
 * wrapping quotes, or an accidentally pasted "MONGO_URI=" prefix without
 * modifying valid usernames, passwords, hosts, or query options.
 * @param {string} rawUri
 * @returns {string}
 */
function normalizeMongoUri(rawUri) {
  if (typeof rawUri !== 'string') return '';

  // Remove invisible BOM/zero-width/CR/LF chars and outer whitespace
  let uri = rawUri
    .replace(/[\u200B-\u200D\uFEFF\r\n]/g, '')
    .trim();

  // Strip accidental wrapping quotes ("..." or '...') from hosting UIs
  if (
    (uri.startsWith('"') && uri.endsWith('"')) ||
    (uri.startsWith("'") && uri.endsWith("'"))
  ) {
    uri = uri.slice(1, -1).trim();
  }

  // Strip accidental "MONGO_URI=" key prefix if pasted into an env value box
  if (/^MONGO_URI\s*=/i.test(uri)) {
    uri = uri.replace(/^MONGO_URI\s*=\s*/i, '').trim();
    if (
      (uri.startsWith('"') && uri.endsWith('"')) ||
      (uri.startsWith("'") && uri.endsWith("'"))
    ) {
      uri = uri.slice(1, -1).trim();
    }
  }

  // Normalize scheme casing (e.g. MongoDB:// -> mongodb://)
  uri = uri.replace(/^mongodb(\+srv)?:\/\//i, (match) => match.toLowerCase());

  return uri;
}

/**
 * Mask password credentials inside a MongoDB URI before logging.
 * @param {string} uri
 * @returns {string}
 */
function maskMongoUri(uri) {
  if (!uri) return 'none';
  return uri.replace(/^([a-z+]+:\/\/[^:@/?#]+:)([^/?#]+)(@)/i, '$1****$3');
}

const connectDB = async () => {
  const rawMongoUri = process.env.MONGO_URI;
  const mongoUri = normalizeMongoUri(rawMongoUri);
  const isProduction = process.env.NODE_ENV === 'production';

  if (!mongoUri) {
    console.error('❌ Database Connection Error: MONGO_URI is not defined in environment variables.');
    console.error('Please configure MONGO_URI in your .env file or hosting environment settings.');
    if (isProduction) {
      process.exit(1);
    }
  }

  // Validate scheme before passing to mongoose.connect
  const hasValidScheme =
    mongoUri.startsWith('mongodb://') || mongoUri.startsWith('mongodb+srv://');

  if (mongoUri && !hasValidScheme) {
    const schemePreview = mongoUri.includes('://')
      ? `${mongoUri.split('://')[0]}://`
      : '(no scheme prefix detected)';
    console.error('======================================================');
    console.error('❌ Database Connection Error: Invalid MONGO_URI scheme.');
    console.error(`   Expected "mongodb://" or "mongodb+srv://", received prefix: ${schemePreview}`);
    console.error('   Verify that MONGO_URI in your environment settings contains only the connection URI without extra text.');
    console.error('======================================================');

    if (isProduction) {
      process.exit(1);
    }
  }

  // Safely mask credentials for clean console logging
  const maskedUri = maskMongoUri(mongoUri);

  if (mongoUri && hasValidScheme) {
    try {
      console.log(`Connecting to MongoDB at: ${maskedUri} ...`);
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
module.exports.normalizeMongoUri = normalizeMongoUri;
module.exports.maskMongoUri = maskMongoUri;
