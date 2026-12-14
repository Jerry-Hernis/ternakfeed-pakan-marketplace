import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '.env') });

import pool from './config/db.js';
import authRoutes from './routes/auth.js';
import storeRoutes from './routes/stores.js';
import productRoutes from './routes/products.js';
import cartRoutes from './routes/cart.js';
import orderRoutes from './routes/orders.js';
import reviewRoutes from './routes/reviews.js';
import adminRoutes from './routes/admin.js';

const app = express();
const PORT = Number(process.env.PORT || 5000);

function getAllowedOrigins() {
  const origins = new Set(['http://localhost:5173', 'http://127.0.0.1:5173']);
  if (process.env.FRONTEND_URL) {
    for (const raw of process.env.FRONTEND_URL.split(',')) {
      const cleaned = raw.trim().replace(/\/+$/, '');
      if (cleaned) origins.add(cleaned);
    }
  }
  return origins;
}

const corsOptions = {
  origin: (origin, callback) => {
    if (!origin) return callback(null, true);
    const normalized = origin.trim().replace(/\/+$/, '');
    const allowed = getAllowedOrigins();
    if (allowed.has(normalized)) {
      return callback(null, true);
    }
    return callback(new Error(`Origin ${origin} tidak diizinkan oleh CORS.`));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};

app.use(cors(corsOptions));
app.options('*', cors(corsOptions));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static uploads folder (for local development fallback)
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Root info
app.get('/', (_req, res) => {
  res.json({
    service: 'TernakFeed Marketplace API',
    status: 'ok',
    endpoints: ['/api/health', '/api/products', '/api/categories', '/api/cities'],
  });
});

// Health check
app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', database: 'connected', timestamp: new Date().toISOString() });
  } catch (err) {
    res.status(500).json({ status: 'error', database: 'disconnected', message: err.message });
  }
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api', storeRoutes);
app.use('/api/products', productRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api', reviewRoutes);
app.use('/api/admin', adminRoutes);

// 404 handler for /api/*
app.use('/api/*', (_req, res) => {
  res.status(404).json({ message: 'Endpoint API tidak ditemukan.' });
});

// Global error handler
app.use((err, _req, res, _next) => {
  console.error('Server error:', err);
  const status = err.statusCode || 500;
  res.status(status).json({
    message: err.message || 'Terjadi kesalahan pada server.',
  });
});

if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`TernakFeed Backend API running at http://localhost:${PORT}`);
  });
}

export default app;
