import express from 'express';
import pool from '../config/db.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

router.use(requireAuth, requireAdmin);

function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

// GET /api/admin/stats
router.get('/stats', async (_req, res, next) => {
  try {
    const [[userStats]] = await pool.query(`
      SELECT
        COUNT(*) AS total_users,
        SUM(role = 'buyer') AS total_buyers,
        SUM(role = 'seller') AS total_sellers
      FROM users
    `);

    const [[storeStats]] = await pool.query(`
      SELECT
        COUNT(*) AS total_stores,
        SUM(is_verified = 1) AS verified_stores,
        SUM(status = 'active') AS active_stores,
        SUM(status = 'suspended') AS suspended_stores
      FROM stores
    `);

    const [[productStats]] = await pool.query('SELECT COUNT(*) AS total_products FROM products');
    const [[categoryStats]] = await pool.query('SELECT COUNT(*) AS total_categories FROM categories');

    const [[orderStats]] = await pool.query(`
      SELECT
        COUNT(*) AS total_orders,
        SUM(payment_status = 'waiting_verification') AS waiting_verification_orders,
        SUM(payment_status = 'paid') AS paid_orders,
        SUM(status = 'completed') AS completed_orders,
        COALESCE(SUM(CASE WHEN payment_status = 'paid' THEN total_amount ELSE 0 END), 0) AS total_gmv
      FROM orders
    `);

    res.json({
      stats: {
        total_users: Number(userStats.total_users || 0),
        total_buyers: Number(userStats.total_buyers || 0),
        total_sellers: Number(userStats.total_sellers || 0),
        total_stores: Number(storeStats.total_stores || 0),
        verified_stores: Number(storeStats.verified_stores || 0),
        active_stores: Number(storeStats.active_stores || 0),
        suspended_stores: Number(storeStats.suspended_stores || 0),
        total_products: Number(productStats.total_products || 0),
        total_categories: Number(categoryStats.total_categories || 0),
        total_orders: Number(orderStats.total_orders || 0),
        waiting_verification_orders: Number(orderStats.waiting_verification_orders || 0),
        paid_orders: Number(orderStats.paid_orders || 0),
        completed_orders: Number(orderStats.completed_orders || 0),
        total_gmv: Number(orderStats.total_gmv || 0),
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/admin/stores
router.get('/stores', async (_req, res, next) => {
  try {
    const [stores] = await pool.query(`
      SELECT s.*,
             u.name AS owner_name,
             u.email AS owner_email,
             u.phone AS owner_phone,
             (SELECT COUNT(*) FROM products p WHERE p.store_id = s.id) AS product_count,
             (SELECT COUNT(*) FROM orders o WHERE o.store_id = s.id) AS order_count
      FROM stores s
      JOIN users u ON u.id = s.user_id
      ORDER BY s.created_at DESC
    `);
    res.json({ stores });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/admin/stores/:id (toggle is_verified & status active/suspended)
router.patch('/stores/:id', async (req, res, next) => {
  try {
    const storeId = Number(req.params.id);
    if (!Number.isInteger(storeId) || storeId <= 0) {
      return res.status(400).json({ message: 'ID toko tidak valid.' });
    }

    const [existing] = await pool.query('SELECT * FROM stores WHERE id = ?', [storeId]);
    if (existing.length === 0) {
      return res.status(404).json({ message: 'Toko tidak ditemukan.' });
    }

    const current = existing[0];
    const nextVerified =
      req.body.is_verified !== undefined ? Boolean(req.body.is_verified) : Boolean(current.is_verified);
    const nextStatus = req.body.status !== undefined ? req.body.status : current.status;

    if (!['active', 'suspended'].includes(nextStatus)) {
      return res.status(400).json({ message: 'Status toko harus "active" atau "suspended".' });
    }

    await pool.query('UPDATE stores SET is_verified = ?, status = ? WHERE id = ?', [
      nextVerified ? 1 : 0,
      nextStatus,
      storeId,
    ]);

    const [updated] = await pool.query('SELECT * FROM stores WHERE id = ?', [storeId]);
    res.json({
      message: 'Status toko berhasil diperbarui.',
      store: updated[0],
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/admin/categories
router.post('/categories', async (req, res, next) => {
  try {
    const name = String(req.body.name || '').trim();
    const slug = slugify(req.body.slug || name);
    if (!name || !slug) {
      return res.status(400).json({ message: 'Nama kategori wajib diisi.' });
    }

    const [dup] = await pool.query('SELECT id FROM categories WHERE slug = ?', [slug]);
    if (dup.length > 0) {
      return res.status(409).json({ message: 'Slug kategori sudah digunakan.' });
    }

    const [result] = await pool.query('INSERT INTO categories (name, slug) VALUES (?, ?)', [
      name,
      slug,
    ]);
    res.status(201).json({
      message: 'Kategori berhasil ditambahkan.',
      category: { id: result.insertId, name, slug },
    });
  } catch (err) {
    next(err);
  }
});

// PUT /api/admin/categories/:id
router.put('/categories/:id', async (req, res, next) => {
  try {
    const catId = Number(req.params.id);
    const name = String(req.body.name || '').trim();
    const slug = slugify(req.body.slug || name);
    if (!Number.isInteger(catId) || catId <= 0) {
      return res.status(400).json({ message: 'ID kategori tidak valid.' });
    }
    if (!name || !slug) {
      return res.status(400).json({ message: 'Nama kategori wajib diisi.' });
    }

    const [dup] = await pool.query('SELECT id FROM categories WHERE slug = ? AND id <> ?', [
      slug,
      catId,
    ]);
    if (dup.length > 0) {
      return res.status(409).json({ message: 'Slug kategori sudah digunakan oleh kategori lain.' });
    }

    const [result] = await pool.query('UPDATE categories SET name = ?, slug = ? WHERE id = ?', [
      name,
      slug,
      catId,
    ]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Kategori tidak ditemukan.' });
    }

    res.json({
      message: 'Kategori berhasil diperbarui.',
      category: { id: catId, name, slug },
    });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/admin/categories/:id
router.delete('/categories/:id', async (req, res, next) => {
  try {
    const catId = Number(req.params.id);
    if (!Number.isInteger(catId) || catId <= 0) {
      return res.status(400).json({ message: 'ID kategori tidak valid.' });
    }

    const [[usage]] = await pool.query(
      'SELECT COUNT(*) AS cnt FROM products WHERE category_id = ?',
      [catId]
    );
    if (Number(usage.cnt) > 0) {
      return res.status(400).json({
        message: `Kategori tidak dapat dihapus karena masih digunakan oleh ${usage.cnt} produk.`,
      });
    }

    const [result] = await pool.query('DELETE FROM categories WHERE id = ?', [catId]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Kategori tidak ditemukan.' });
    }

    res.json({ message: 'Kategori berhasil dihapus.' });
  } catch (err) {
    next(err);
  }
});

// GET /api/admin/products
router.get('/products', async (_req, res, next) => {
  try {
    const [products] = await pool.query(`
      SELECT p.*,
             c.name AS category_name,
             s.store_name,
             s.city,
             s.status AS store_status,
             s.is_verified,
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
      ORDER BY p.created_at DESC
    `);
    res.json({ products });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/admin/products/:id
router.delete('/products/:id', async (req, res, next) => {
  try {
    const productId = Number(req.params.id);
    if (!Number.isInteger(productId) || productId <= 0) {
      return res.status(400).json({ message: 'ID produk tidak valid.' });
    }

    const [result] = await pool.query('DELETE FROM products WHERE id = ?', [productId]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Produk tidak ditemukan.' });
    }

    res.json({ message: 'Produk berhasil dihapus oleh Admin.' });
  } catch (err) {
    next(err);
  }
});

// GET /api/admin/orders
router.get('/orders', async (_req, res, next) => {
  try {
    const [orders] = await pool.query(`
      SELECT o.*,
             u.name AS buyer_name,
             u.email AS buyer_email,
             s.store_name,
             s.city AS store_city,
             (SELECT COUNT(*) FROM order_items oi WHERE oi.order_id = o.id) AS item_count
      FROM orders o
      JOIN users u ON u.id = o.buyer_id
      JOIN stores s ON s.id = o.store_id
      ORDER BY o.created_at DESC, o.id DESC
    `);
    res.json({ orders });
  } catch (err) {
    next(err);
  }
});

export default router;
