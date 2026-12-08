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
const allowedOrigins = (process.env.CLIENT_URL || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

const corsOptions = {
  origin: (origin, callback) => {
    // Allow requests with no Origin header (same-origin browser requests, curl, health checks)
    if (!origin) return callback(null, true);

    // Allow all origins if explicitly configured as '*'
    if (allowedOrigins.includes('*')) return callback(null, true);

    // Allow configured CLIENT_URL origins
    if (allowedOrigins.includes(origin)) return callback(null, true);

    // Allow Render preview/production subdomains of this app or localhost in development
    if (process.env.NODE_ENV !== 'production') {
      if (
        origin.startsWith('http://localhost:') ||
        origin.startsWith('http://127.0.0.1:') ||
        origin === 'null'
      ) {
        return callback(null, true);
      }
    }

    // In unified deployment mode (no CLIENT_URL specified), allow same-origin host
    if (allowedOrigins.length === 0) {
      return callback(null, true);
    }

    return callback(new Error(`CORS policy blocked request from origin: ${origin}`));
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true
};

app.use(cors(corsOptions));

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
