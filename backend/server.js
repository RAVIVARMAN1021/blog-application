const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');
const mongoose = require('mongoose');
const connectDB = require('./config/db');

// Load environment variables from backend/.env if present (safe in production where env vars are injected)
dotenv.config({ path: path.join(__dirname, '.env') });
dotenv.config();

// Connect to MongoDB
connectDB();

const app = express();

// Trust reverse proxy headers (required on Render / cloud load balancers)
app.set('trust proxy', 1);

// Configure CORS policy
const normalizeOrigin = (origin) => {
  if (typeof origin !== 'string') return '';
  let cleaned = origin.trim();
  if (
    (cleaned.startsWith('"') && cleaned.endsWith('"')) ||
    (cleaned.startsWith("'") && cleaned.endsWith("'"))
  ) {
    cleaned = cleaned.slice(1, -1).trim();
  }
  return cleaned.replace(/\/+$/, '').toLowerCase();
};

const configuredOrigins = (process.env.CLIENT_URL || '')
  .split(',')
  .map(normalizeOrigin)
  .filter((origin) => origin && origin !== '*');

// Also trust Render's built-in public URL if injected
if (process.env.RENDER_EXTERNAL_URL) {
  const renderOrigin = normalizeOrigin(process.env.RENDER_EXTERNAL_URL);
  if (renderOrigin && !configuredOrigins.includes(renderOrigin)) {
    configuredOrigins.push(renderOrigin);
  }
}

const isLocalDevOrigin = (normalizedOrigin) =>
  normalizedOrigin.startsWith('http://localhost:') ||
  normalizedOrigin.startsWith('http://127.0.0.1:') ||
  normalizedOrigin === 'null';

const corsOptionsDelegate = (req, callback) => {
  const rawOrigin = req.headers.origin;
  const baseOptions = {
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
    optionsSuccessStatus: 204
  };

  // Allow non-browser / same-origin requests without an Origin header (health checks, curl)
  if (!rawOrigin) {
    return callback(null, { ...baseOptions, origin: true });
  }

  const normalizedRequestOrigin = normalizeOrigin(rawOrigin);

  // Determine the server's own origin (respecting reverse proxy headers on Render)
  const host = req.get('host');
  const forwardedProto = (req.headers['x-forwarded-proto'] || req.protocol || 'http')
    .split(',')[0]
    .trim();
  const sameServerOrigin = host ? normalizeOrigin(`${forwardedProto}://${host}`) : '';

  // 1. Always allow same-origin requests (unified Render full-stack hosting)
  if (sameServerOrigin && normalizedRequestOrigin === sameServerOrigin) {
    return callback(null, { ...baseOptions, origin: rawOrigin });
  }

  // 2. Allow explicitly configured origins from CLIENT_URL / RENDER_EXTERNAL_URL
  if (configuredOrigins.includes(normalizedRequestOrigin)) {
    return callback(null, { ...baseOptions, origin: rawOrigin });
  }

  // 3. Allow localhost / 127.0.0.1 origins during local development
  if (process.env.NODE_ENV !== 'production' && isLocalDevOrigin(normalizedRequestOrigin)) {
    return callback(null, { ...baseOptions, origin: rawOrigin });
  }

  return callback(new Error(`CORS policy blocked request from origin: ${rawOrigin}`));
};

app.use(cors(corsOptionsDelegate));

// Body parser middleware with generous limits for image uploads
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Simple request logger in development
if (process.env.NODE_ENV !== 'production') {
  app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl}`);
    next();
  });
}

// Health check endpoint (used by Render & monitoring)
app.get('/api/health', (req, res) => {
  const dbReady = mongoose.connection.readyState === 1;
  res.status(200).json({
    success: true,
    status: 'ok',
    message: 'Blogverse API is active and healthy',
    environment: process.env.NODE_ENV || 'development',
    database: dbReady ? 'connected' : 'connecting',
    uptime: Math.round(process.uptime()),
    timestamp: new Date().toISOString()
  });
});

// API Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/blogs', require('./routes/blogRoutes'));

// 404 Handler for undefined API routes
app.use('/api', (req, res) => {
  res.status(404).json({
    success: false,
    message: `API route not found: ${req.method} ${req.originalUrl}`
  });
});

// Serve Static Frontend Assets (Unified Full-Stack Deployment Support)
const frontendRoot = path.resolve(__dirname, '..');

// Prevent direct HTTP access to backend source, env files, git metadata, or config scripts
app.use((req, res, next) => {
  const reqPath = req.path.toLowerCase();
  if (
    reqPath.startsWith('/backend') ||
    reqPath.startsWith('/.') ||
    reqPath.endsWith('.ps1') ||
    reqPath === '/readme.md' ||
    reqPath === '/render.yaml'
  ) {
    return res.status(404).send('Not Found');
  }
  next();
});

app.use(express.static(frontendRoot, { dotfiles: 'ignore' }));

// Fallback for non-API unknown routes
app.use((req, res) => {
  if (req.accepts('html')) {
    return res.status(404).sendFile(path.join(frontendRoot, 'index.html'));
  }
  return res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`
  });
});

// Centralized Error Handling Middleware
app.use((err, req, res, next) => {
  console.error('Unhandled Server Error:', err.stack || err);
  const statusCode = err.message && err.message.startsWith('CORS policy')
    ? 403
    : res.statusCode === 200
      ? 500
      : res.statusCode;

  res.status(statusCode).json({
    success: false,
    message: err.message || 'Internal Server Error',
    stack: process.env.NODE_ENV === 'production' ? null : err.stack
  });
});

const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, () => {
  console.log(`\n======================================================`);
  console.log(`🚀 Blogverse Full-Stack Server running on port ${PORT}`);
  console.log(`🌐 Web App URL: http://localhost:${PORT}`);
  console.log(`📡 Base API URL: http://localhost:${PORT}/api`);
  console.log(`🩺 Health Check: http://localhost:${PORT}/api/health`);
  console.log(`======================================================\n`);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (err) => {
  console.error('Unhandled Promise Rejection:', err.message);
});

module.exports = { app, server };
