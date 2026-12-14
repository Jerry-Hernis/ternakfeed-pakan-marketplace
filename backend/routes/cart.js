import express from 'express';
import pool from '../config/db.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

const SHIPPING_RATES = {
  pickup: 0,
  store_courier: 1500,
  cargo: 2500,
};

function requireBuyer(req, res, next) {
  if (req.user.role !== 'buyer') {
    return res.status(403).json({
      message: 'Keranjang belanja hanya dapat digunakan oleh akun Buyer (Pembeli).',
    });
  }
  next();
}

// GET /api/cart (grouped per store_id + shipping previews)
router.get('/', requireAuth, requireBuyer, async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT ci.id AS cart_item_id,
              ci.product_id,
              ci.quantity,
              p.name,
              p.brand,
              p.price,
              p.weight_kg,
              p.stock,
              p.image_url,
              p.nutrition_info,
              p.expired_date,
              s.id AS store_id,
              s.store_name,
              s.city,
              s.is_verified,
              s.status AS store_status,
              s.whatsapp_number,
              s.bank_name,
              s.bank_account_number,
              s.bank_account_holder,
              s.qris_image_url
       FROM cart_items ci
       JOIN products p ON p.id = ci.product_id
       JOIN stores s ON s.id = p.store_id
       WHERE ci.user_id = ?
       ORDER BY s.id ASC, ci.id DESC`,
      [req.user.id]
    );

    const storeMap = new Map();
    let totalItems = 0;

    for (const r of rows) {
      const qty = Number(r.quantity);
      const price = Number(r.price);
      const weightKg = Number(r.weight_kg);
      const itemSubtotal = price * qty;
      const itemWeightKg = Number((weightKg * qty).toFixed(2));
      totalItems += qty;

      if (!storeMap.has(r.store_id)) {
        storeMap.set(r.store_id, {
          store_id: r.store_id,
          store_name: r.store_name,
          city: r.city,
          is_verified: Boolean(r.is_verified),
          store_status: r.store_status,
          whatsapp_number: r.whatsapp_number,
          bank_name: r.bank_name,
          bank_account_number: r.bank_account_number,
          bank_account_holder: r.bank_account_holder,
          qris_image_url: r.qris_image_url,
          has_bank_transfer: Boolean(r.bank_name && r.bank_account_number),
          has_qris: Boolean(r.qris_image_url),
          total_weight_kg: 0,
          subtotal: 0,
          items: [],
        });
      }

      const group = storeMap.get(r.store_id);
      group.items.push({
        id: r.cart_item_id,
        product_id: r.product_id,
        name: r.name,
        brand: r.brand,
        price,
        weight_kg: weightKg,
        stock: Number(r.stock),
        quantity: qty,
        image_url: r.image_url,
        nutrition_info: r.nutrition_info,
        expired_date: r.expired_date,
        item_subtotal: itemSubtotal,
        item_weight_kg: itemWeightKg,
      });
      group.subtotal += itemSubtotal;
      group.total_weight_kg = Number((group.total_weight_kg + itemWeightKg).toFixed(2));
    }

    const stores = Array.from(storeMap.values()).map((g) => ({
      ...g,
      shipping_options: {
        pickup: 0,
        store_courier: Math.round(g.total_weight_kg * SHIPPING_RATES.store_courier),
        cargo: Math.round(g.total_weight_kg * SHIPPING_RATES.cargo),
      },
    }));

    res.json({
      items: rows,
      stores,
      total_items: totalItems,
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/cart
router.post('/', requireAuth, requireBuyer, async (req, res, next) => {
  try {
    const productId = Number(req.body.product_id);
    const quantity = Number(req.body.quantity ?? 1);

    if (!Number.isInteger(productId) || productId <= 0) {
      return res.status(400).json({ message: 'Produk tidak valid.' });
    }
    if (!Number.isInteger(quantity) || quantity <= 0) {
      return res.status(400).json({ message: 'Jumlah pembelian minimal 1.' });
    }

    const [products] = await pool.query(
      `SELECT p.id, p.name, p.stock, s.status AS store_status
       FROM products p
       JOIN stores s ON s.id = p.store_id
       WHERE p.id = ?`,
      [productId]
    );
    if (products.length === 0) {
      return res.status(404).json({ message: 'Produk tidak ditemukan.' });
    }
    const product = products[0];
    if (product.store_status !== 'active') {
      return res.status(400).json({ message: 'Toko sedang tidak aktif.' });
    }

    const [existing] = await pool.query(
      'SELECT id, quantity FROM cart_items WHERE user_id = ? AND product_id = ?',
      [req.user.id, productId]
    );

    const newQuantity = existing.length > 0 ? Number(existing[0].quantity) + quantity : quantity;
    if (newQuantity > Number(product.stock)) {
      return res.status(400).json({
        message: `Stok "${product.name}" tidak mencukupi. Stok tersedia: ${product.stock}.`,
      });
    }

    if (existing.length > 0) {
      await pool.query('UPDATE cart_items SET quantity = ? WHERE id = ?', [
        newQuantity,
        existing[0].id,
      ]);
    } else {
      await pool.query(
        'INSERT INTO cart_items (user_id, product_id, quantity) VALUES (?, ?, ?)',
        [req.user.id, productId, newQuantity]
      );
    }

    res.status(201).json({
      message: `"${product.name}" berhasil ditambahkan ke keranjang.`,
      quantity: newQuantity,
    });
  } catch (err) {
    next(err);
  }
});

// PUT /api/cart/:id
router.put('/:id', requireAuth, requireBuyer, async (req, res, next) => {
  try {
    const cartItemId = Number(req.params.id);
    const quantity = Number(req.body.quantity);

    if (!Number.isInteger(cartItemId) || cartItemId <= 0) {
      return res.status(400).json({ message: 'ID item keranjang tidak valid.' });
    }
    if (!Number.isInteger(quantity) || quantity <= 0) {
      return res.status(400).json({ message: 'Jumlah item minimal 1.' });
    }

    const [rows] = await pool.query(
      `SELECT ci.id, p.name, p.stock
       FROM cart_items ci
       JOIN products p ON p.id = ci.product_id
       WHERE ci.id = ? AND ci.user_id = ?`,
      [cartItemId, req.user.id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Item keranjang tidak ditemukan.' });
    }
    if (quantity > Number(rows[0].stock)) {
      return res.status(400).json({
        message: `Stok "${rows[0].name}" hanya tersisa ${rows[0].stock}.`,
      });
    }

    await pool.query('UPDATE cart_items SET quantity = ? WHERE id = ?', [quantity, cartItemId]);
    res.json({ message: 'Jumlah item keranjang diperbarui.', quantity });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/cart/:id
router.delete('/:id', requireAuth, requireBuyer, async (req, res, next) => {
  try {
    const cartItemId = Number(req.params.id);
    if (!Number.isInteger(cartItemId) || cartItemId <= 0) {
      return res.status(400).json({ message: 'ID item keranjang tidak valid.' });
    }

    const [result] = await pool.query(
      'DELETE FROM cart_items WHERE id = ? AND user_id = ?',
      [cartItemId, req.user.id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Item keranjang tidak ditemukan.' });
    }
    res.json({ message: 'Item berhasil dihapus dari keranjang.' });
  } catch (err) {
    next(err);
  }
});

export default router;
