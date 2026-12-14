import express from 'express';
import pool from '../config/db.js';
import { requireAuth, requireSeller } from '../middleware/auth.js';
import { uploadQris, saveUploadedImage } from '../middleware/upload.js';

const router = express.Router();
const ALLOWED_CITIES = ['Makale', 'Rantepao'];

// GET /api/stats/public (ringkasan statistik nyata untuk Landing Page)
router.get('/stats/public', async (_req, res, next) => {
  try {
    const [[storeStats]] = await pool.query(`
      SELECT
        COUNT(*) AS active_stores,
        SUM(is_verified = 1) AS verified_stores
      FROM stores
      WHERE status = 'active'
    `);
    const [[prodStats]] = await pool.query(`
      SELECT COUNT(*) AS total_products
      FROM products p
      JOIN stores s ON s.id = p.store_id
      WHERE s.status = 'active'
    `);
    const [[revStats]] = await pool.query(`
      SELECT
        COUNT(*) AS total_reviews,
        COALESCE(ROUND(AVG(rating), 1), 4.9) AS avg_rating
      FROM reviews
    `);

    res.json({
      stats: {
        active_stores: Number(storeStats.active_stores || 0),
        verified_stores: Number(storeStats.verified_stores || 0),
        total_products: Number(prodStats.total_products || 0),
        total_reviews: Number(revStats.total_reviews || 0),
        avg_rating: Number(revStats.avg_rating || 4.9),
        service_cities: ALLOWED_CITIES,
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/categories
router.get('/categories', async (_req, res, next) => {
  try {
    const [rows] = await pool.query(`
      SELECT c.id, c.name, c.slug,
        COUNT(CASE WHEN s.status = 'active' THEN p.id END) AS product_count
      FROM categories c
      LEFT JOIN products p ON p.category_id = c.id
      LEFT JOIN stores s ON s.id = p.store_id
      GROUP BY c.id, c.name, c.slug
      ORDER BY c.id ASC
    `);
    res.json({ categories: rows });
  } catch (err) {
    next(err);
  }
});

// GET /api/cities (khusus wilayah layanan Makale & Rantepao)
router.get('/cities', async (_req, res) => {
  res.json({ cities: ALLOWED_CITIES });
});

// GET /api/stores/:id (public store profile + active products)
router.get('/stores/:id', async (req, res, next) => {
  try {
    const storeId = Number(req.params.id);
    if (!Number.isInteger(storeId) || storeId <= 0) {
      return res.status(400).json({ message: 'ID toko tidak valid.' });
    }

    const [stores] = await pool.query(
      `SELECT s.id, s.store_name, s.city, s.description, s.whatsapp_number,
              s.bank_name, s.qris_image_url, s.is_verified, s.status, s.created_at,
              u.name AS owner_name,
              rev.avg_rating,
              COALESCE(rev.total_reviews, 0) AS total_reviews
       FROM stores s
       JOIN users u ON u.id = s.user_id
       LEFT JOIN (
         SELECT p.store_id, ROUND(AVG(r.rating), 1) AS avg_rating, COUNT(r.id) AS total_reviews
         FROM products p
         JOIN reviews r ON r.product_id = p.id
         GROUP BY p.store_id
       ) rev ON rev.store_id = s.id
       WHERE s.id = ?`,
      [storeId]
    );

    if (stores.length === 0) {
      return res.status(404).json({ message: 'Toko tidak ditemukan.' });
    }

    const store = stores[0];
    if (store.status !== 'active') {
      return res.status(403).json({ message: 'Toko ini sedang dinonaktifkan sementara oleh Admin.' });
    }

    const [products] = await pool.query(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug,
              s.store_name, s.city, s.is_verified,
              COALESCE(rev.avg_rating, 0) AS avg_rating,
              COALESCE(rev.review_count, 0) AS review_count
       FROM products p
       JOIN categories c ON c.id = p.category_id
       JOIN stores s ON s.id = p.store_id
       LEFT JOIN (
         SELECT product_id, ROUND(AVG(rating), 1) AS avg_rating, COUNT(*) AS review_count
         FROM reviews
         GROUP BY product_id
       ) rev ON rev.product_id = p.id
       WHERE p.store_id = ?
       ORDER BY p.created_at DESC`,
      [storeId]
    );

    res.json({ store, products });
  } catch (err) {
    next(err);
  }
});

// GET /api/seller/store (detail toko + setting pembayaran sendiri)
router.get('/seller/store', requireAuth, requireSeller, async (req, res) => {
  res.json({ store: req.store });
});

// PUT /api/seller/store (update profil toko, WA, rekening bank statis, upload/ganti QRIS)
router.put(
  '/seller/store',
  requireAuth,
  requireSeller,
  uploadQris.single('qris_image'),
  async (req, res, next) => {
    try {
      const {
        store_name,
        city,
        description,
        whatsapp_number,
        bank_name,
        bank_account_number,
        bank_account_holder,
      } = req.body;

      const updatedStoreName = (store_name ?? req.store.store_name ?? '').trim();
      const updatedCity = (city ?? req.store.city ?? '').trim();
      if (!updatedStoreName || !updatedCity) {
        return res.status(400).json({ message: 'Nama toko dan kota tidak boleh kosong.' });
      }
      if (!ALLOWED_CITIES.includes(updatedCity)) {
        return res.status(400).json({
          message: 'Kota toko hanya mendukung wilayah Makale atau Rantepao.',
        });
      }

      let normalizedWa = req.store.whatsapp_number;
      if (whatsapp_number !== undefined) {
        const cleanWa = String(whatsapp_number).replace(/[^0-9]/g, '');
        normalizedWa = cleanWa ? (cleanWa.startsWith('0') ? `62${cleanWa.slice(1)}` : cleanWa) : null;
      }

      const qrisImageUrl = req.file
        ? await saveUploadedImage(req.file, 'qris')
        : req.store.qris_image_url;

      await pool.query(
        `UPDATE stores
         SET store_name = ?,
             city = ?,
             description = ?,
             whatsapp_number = ?,
             bank_name = ?,
             bank_account_number = ?,
             bank_account_holder = ?,
             qris_image_url = ?
         WHERE id = ?`,
        [
          updatedStoreName,
          updatedCity,
          description !== undefined ? description.trim() || null : req.store.description,
          normalizedWa,
          bank_name !== undefined ? bank_name.trim() || null : req.store.bank_name,
          bank_account_number !== undefined
            ? bank_account_number.trim() || null
            : req.store.bank_account_number,
          bank_account_holder !== undefined
            ? bank_account_holder.trim() || null
            : req.store.bank_account_holder,
          qrisImageUrl,
          req.store.id,
        ]
      );

      const [rows] = await pool.query('SELECT * FROM stores WHERE id = ?', [req.store.id]);
      res.json({
        message: 'Profil toko dan pengaturan pembayaran berhasil diperbarui.',
        store: rows[0],
      });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
