import express from 'express';
import pool from '../config/db.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

// POST /api/reviews (validasi order milik buyer & status completed)
router.post('/reviews', requireAuth, async (req, res, next) => {
  try {
    if (req.user.role !== 'buyer') {
      return res.status(403).json({ message: 'Hanya Buyer yang dapat memberikan ulasan.' });
    }

    const orderId = Number(req.body.order_id);
    const productId = Number(req.body.product_id);
    const rating = Number(req.body.rating);
    const comment = String(req.body.comment || '').trim();

    if (!Number.isInteger(orderId) || orderId <= 0 || !Number.isInteger(productId) || productId <= 0) {
      return res.status(400).json({ message: 'Order ID dan Product ID wajib valid.' });
    }
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({ message: 'Rating harus berupa angka 1 sampai 5.' });
    }

    const [orders] = await pool.query(
      'SELECT id, status FROM orders WHERE id = ? AND buyer_id = ?',
      [orderId, req.user.id]
    );
    if (orders.length === 0) {
      return res.status(404).json({ message: 'Pesanan tidak ditemukan pada akun Anda.' });
    }
    if (orders[0].status !== 'completed') {
      return res.status(400).json({
        message: 'Ulasan hanya dapat diberikan setelah pesanan berstatus selesai (completed).',
      });
    }

    const [items] = await pool.query(
      'SELECT id FROM order_items WHERE order_id = ? AND product_id = ?',
      [orderId, productId]
    );
    if (items.length === 0) {
      return res.status(400).json({ message: 'Produk tidak ditemukan dalam pesanan ini.' });
    }

    const [existing] = await pool.query(
      'SELECT id FROM reviews WHERE order_id = ? AND product_id = ? AND buyer_id = ?',
      [orderId, productId, req.user.id]
    );
    if (existing.length > 0) {
      return res.status(409).json({ message: 'Anda sudah memberikan ulasan untuk produk pada pesanan ini.' });
    }

    const [resInsert] = await pool.query(
      'INSERT INTO reviews (order_id, product_id, buyer_id, rating, comment) VALUES (?, ?, ?, ?, ?)',
      [orderId, productId, req.user.id, rating, comment || null]
    );

    const [rows] = await pool.query(
      `SELECT r.*, u.name AS buyer_name
       FROM reviews r
       JOIN users u ON u.id = r.buyer_id
       WHERE r.id = ?`,
      [resInsert.insertId]
    );

    res.status(201).json({
      message: 'Terima kasih! Ulasan Anda berhasil dikirim.',
      review: rows[0],
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/reviews/recent (ulasan terbaru untuk section testimoni Home)
router.get('/reviews/recent', async (_req, res, next) => {
  try {
    const [reviews] = await pool.query(`
      SELECT r.id, r.rating, r.comment, r.created_at,
             u.name AS buyer_name,
             p.name AS product_name,
             s.store_name,
             s.city AS store_city
      FROM reviews r
      JOIN users u ON u.id = r.buyer_id
      JOIN products p ON p.id = r.product_id
      JOIN stores s ON s.id = p.store_id
      WHERE s.status = 'active'
      ORDER BY r.created_at DESC
      LIMIT 6
    `);
    res.json({ reviews });
  } catch (err) {
    next(err);
  }
});

// GET /api/products/:id/reviews
router.get('/products/:id/reviews', async (req, res, next) => {
  try {
    const productId = Number(req.params.id);
    if (!Number.isInteger(productId) || productId <= 0) {
      return res.status(400).json({ message: 'ID produk tidak valid.' });
    }

    const [reviews] = await pool.query(
      `SELECT r.id, r.order_id, r.product_id, r.buyer_id, r.rating, r.comment, r.created_at,
              u.name AS buyer_name
       FROM reviews r
       JOIN users u ON u.id = r.buyer_id
       WHERE r.product_id = ?
       ORDER BY r.created_at DESC`,
      [productId]
    );

    const avgRating =
      reviews.length > 0
        ? Number((reviews.reduce((acc, r) => acc + Number(r.rating), 0) / reviews.length).toFixed(1))
        : 0;

    res.json({
      reviews,
      avg_rating: avgRating,
      review_count: reviews.length,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
