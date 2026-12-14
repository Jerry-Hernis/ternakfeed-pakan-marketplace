import express from 'express';
import pool from '../config/db.js';
import { requireAuth, requireSeller } from '../middleware/auth.js';
import { uploadProduct, saveUploadedImage } from '../middleware/upload.js';

const router = express.Router();

// GET /api/products (hanya toko active, filter search/category/city/sort/page/limit + avg_rating)
router.get('/', async (req, res, next) => {
  try {
    const {
      search = '',
      category = '',
      city = '',
      store_id = '',
      sort = 'newest',
      page = '1',
      limit = '12',
    } = req.query;

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 12));
    const offset = (pageNum - 1) * limitNum;

    const conditions = ["s.status = 'active'"];
    const params = [];

    if (search && search.trim()) {
      const like = `%${search.trim()}%`;
      conditions.push(
        '(p.name LIKE ? OR p.brand LIKE ? OR p.nutrition_info LIKE ? OR p.description LIKE ? OR s.store_name LIKE ?)'
      );
      params.push(like, like, like, like, like);
    }

    if (category && String(category).trim()) {
      const catVal = String(category).trim();
      if (/^\d+$/.test(catVal)) {
        conditions.push('p.category_id = ?');
        params.push(Number(catVal));
      } else {
        conditions.push('c.slug = ?');
        params.push(catVal);
      }
    }

    if (city && city.trim()) {
      conditions.push('s.city = ?');
      params.push(city.trim());
    }

    if (store_id && /^\d+$/.test(String(store_id))) {
      conditions.push('p.store_id = ?');
      params.push(Number(store_id));
    }

    const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    let orderBy = 'p.created_at DESC, p.id DESC';
    if (sort === 'price_asc') orderBy = 'p.price ASC, p.id DESC';
    else if (sort === 'price_desc') orderBy = 'p.price DESC, p.id DESC';

    const [countRows] = await pool.query(
      `SELECT COUNT(*) AS total
       FROM products p
       JOIN stores s ON s.id = p.store_id
       JOIN categories c ON c.id = p.category_id
       ${whereSql}`,
      params
    );
    const total = Number(countRows[0]?.total || 0);

    const [products] = await pool.query(
      `SELECT p.*,
              c.name AS category_name,
              c.slug AS category_slug,
              s.store_name,
              s.city,
              s.is_verified,
              s.whatsapp_number,
              COALESCE(rev.avg_rating, 0) AS avg_rating,
              COALESCE(rev.review_count, 0) AS review_count
       FROM products p
       JOIN stores s ON s.id = p.store_id
       JOIN categories c ON c.id = p.category_id
       LEFT JOIN (
         SELECT product_id, ROUND(AVG(rating), 1) AS avg_rating, COUNT(*) AS review_count
         FROM reviews
         GROUP BY product_id
       ) rev ON rev.product_id = p.id
       ${whereSql}
       ORDER BY ${orderBy}
       LIMIT ? OFFSET ?`,
      [...params, limitNum, offset]
    );

    res.json({
      products,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.max(1, Math.ceil(total / limitNum)),
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/products/seller/mine (semua produk milik seller login)
router.get('/seller/mine', requireAuth, requireSeller, async (req, res, next) => {
  try {
    const [products] = await pool.query(
      `SELECT p.*,
              c.name AS category_name,
              c.slug AS category_slug,
              COALESCE(rev.avg_rating, 0) AS avg_rating,
              COALESCE(rev.review_count, 0) AS review_count
       FROM products p
       JOIN categories c ON c.id = p.category_id
       LEFT JOIN (
         SELECT product_id, ROUND(AVG(rating), 1) AS avg_rating, COUNT(*) AS review_count
         FROM reviews
         GROUP BY product_id
       ) rev ON rev.product_id = p.id
       WHERE p.store_id = ?
       ORDER BY p.created_at DESC, p.id DESC`,
      [req.store.id]
    );
    res.json({ products });
  } catch (err) {
    next(err);
  }
});

// GET /api/products/:id (termasuk detail toko, WA, dan ulasan)
router.get('/:id', async (req, res, next) => {
  try {
    const productId = Number(req.params.id);
    if (!Number.isInteger(productId) || productId <= 0) {
      return res.status(400).json({ message: 'ID produk tidak valid.' });
    }

    const [rows] = await pool.query(
      `SELECT p.*,
              c.name AS category_name,
              c.slug AS category_slug,
              s.store_name,
              s.city,
              s.description AS store_description,
              s.whatsapp_number,
              s.is_verified,
              s.status AS store_status,
              s.bank_name,
              s.qris_image_url,
              COALESCE(rev.avg_rating, 0) AS avg_rating,
              COALESCE(rev.review_count, 0) AS review_count
       FROM products p
       JOIN stores s ON s.id = p.store_id
       JOIN categories c ON c.id = p.category_id
       LEFT JOIN (
         SELECT product_id, ROUND(AVG(rating), 1) AS avg_rating, COUNT(*) AS review_count
         FROM reviews
         GROUP BY product_id
       ) rev ON rev.product_id = p.id
       WHERE p.id = ?`,
      [productId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Produk tidak ditemukan.' });
    }

    const product = rows[0];
    if (product.store_status !== 'active') {
      return res.status(404).json({ message: 'Produk tidak tersedia karena toko sedang dinonaktifkan.' });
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

    res.json({ product, reviews });
  } catch (err) {
    next(err);
  }
});

function validateProductPayload(body) {
  const name = String(body.name || '').trim();
  const brand = String(body.brand || '').trim();
  const categoryId = Number(body.category_id);
  const price = Number(body.price);
  const weightKg = Number(body.weight_kg);
  const stock = Number(body.stock);
  const description = body.description !== undefined ? String(body.description).trim() : '';
  const nutritionInfo = body.nutrition_info !== undefined ? String(body.nutrition_info).trim() : '';
  const expiredDate = body.expired_date ? String(body.expired_date).trim() : null;

  if (!name) return { error: 'Nama produk pakan wajib diisi.' };
  if (!brand) return { error: 'Merek pakan wajib diisi.' };
  if (!Number.isInteger(categoryId) || categoryId <= 0) {
    return { error: 'Kategori pakan wajib dipilih.' };
  }
  if (!Number.isFinite(price) || price <= 0) {
    return { error: 'Harga pakan harus lebih besar dari Rp 0.' };
  }
  if (!Number.isFinite(weightKg) || weightKg <= 0) {
    return { error: 'Berat kemasan (kg) harus lebih besar dari 0.' };
  }
  if (!Number.isInteger(stock) || stock < 0) {
    return { error: 'Stok tidak boleh kurang dari 0 dan harus berupa bilangan bulat.' };
  }
  if (expiredDate && !/^\d{4}-\d{2}-\d{2}$/.test(expiredDate)) {
    return { error: 'Format tanggal kedaluwarsa harus YYYY-MM-DD.' };
  }

  return {
    data: {
      name,
      brand,
      category_id: categoryId,
      price,
      weight_kg: Number(weightKg.toFixed(2)),
      stock,
      description: description || null,
      nutrition_info: nutritionInfo || null,
      expired_date: expiredDate,
    },
  };
}

// POST /api/products (seller)
router.post(
  '/',
  requireAuth,
  requireSeller,
  uploadProduct.single('image'),
  async (req, res, next) => {
    try {
      if (req.store.status !== 'active') {
        return res.status(403).json({
          message: 'Toko Anda sedang disuspend oleh Admin sehingga tidak dapat menambah produk baru.',
        });
      }

      const { error, data } = validateProductPayload(req.body);
      if (error) return res.status(400).json({ message: error });

      const [cats] = await pool.query('SELECT id FROM categories WHERE id = ?', [data.category_id]);
      if (cats.length === 0) {
        return res.status(400).json({ message: 'Kategori pakan tidak ditemukan.' });
      }

      const imageUrl = req.file ? await saveUploadedImage(req.file, 'products') : null;

      const [result] = await pool.query(
        `INSERT INTO products
         (store_id, category_id, name, brand, description, nutrition_info, expired_date, price, weight_kg, stock, image_url)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          req.store.id,
          data.category_id,
          data.name,
          data.brand,
          data.description,
          data.nutrition_info,
          data.expired_date,
          data.price,
          data.weight_kg,
          data.stock,
          imageUrl,
        ]
      );

      const [rows] = await pool.query(
        `SELECT p.*, c.name AS category_name
         FROM products p
         JOIN categories c ON c.id = p.category_id
         WHERE p.id = ?`,
        [result.insertId]
      );

      res.status(201).json({
        message: 'Produk pakan berhasil ditambahkan.',
        product: rows[0],
      });
    } catch (err) {
      next(err);
    }
  }
);

// PUT /api/products/:id (seller)
router.put(
  '/:id',
  requireAuth,
  requireSeller,
  uploadProduct.single('image'),
  async (req, res, next) => {
    try {
      const productId = Number(req.params.id);
      if (!Number.isInteger(productId) || productId <= 0) {
        return res.status(400).json({ message: 'ID produk tidak valid.' });
      }

      const [existing] = await pool.query(
        'SELECT * FROM products WHERE id = ? AND store_id = ?',
        [productId, req.store.id]
      );
      if (existing.length === 0) {
        return res.status(404).json({ message: 'Produk tidak ditemukan di toko Anda.' });
      }

      const { error, data } = validateProductPayload(req.body);
      if (error) return res.status(400).json({ message: error });

      const [cats] = await pool.query('SELECT id FROM categories WHERE id = ?', [data.category_id]);
      if (cats.length === 0) {
        return res.status(400).json({ message: 'Kategori pakan tidak ditemukan.' });
      }

      const imageUrl = req.file
        ? await saveUploadedImage(req.file, 'products')
        : existing[0].image_url;

      await pool.query(
        `UPDATE products
         SET category_id = ?, name = ?, brand = ?, description = ?, nutrition_info = ?,
             expired_date = ?, price = ?, weight_kg = ?, stock = ?, image_url = ?
         WHERE id = ? AND store_id = ?`,
        [
          data.category_id,
          data.name,
          data.brand,
          data.description,
          data.nutrition_info,
          data.expired_date,
          data.price,
          data.weight_kg,
          data.stock,
          imageUrl,
          productId,
          req.store.id,
        ]
      );

      const [rows] = await pool.query(
        `SELECT p.*, c.name AS category_name
         FROM products p
         JOIN categories c ON c.id = p.category_id
         WHERE p.id = ?`,
        [productId]
      );

      res.json({
        message: 'Produk pakan berhasil diperbarui.',
        product: rows[0],
      });
    } catch (err) {
      next(err);
    }
  }
);

// DELETE /api/products/:id (seller)
router.delete('/:id', requireAuth, requireSeller, async (req, res, next) => {
  try {
    const productId = Number(req.params.id);
    if (!Number.isInteger(productId) || productId <= 0) {
      return res.status(400).json({ message: 'ID produk tidak valid.' });
    }

    const [result] = await pool.query(
      'DELETE FROM products WHERE id = ? AND store_id = ?',
      [productId, req.store.id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Produk tidak ditemukan di toko Anda.' });
    }

    res.json({ message: 'Produk berhasil dihapus.' });
  } catch (err) {
    next(err);
  }
});

export default router;
