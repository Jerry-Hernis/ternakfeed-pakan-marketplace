import express from 'express';
import pool from '../config/db.js';
import { requireAuth, requireSeller } from '../middleware/auth.js';
import { uploadPayment, saveUploadedImage } from '../middleware/upload.js';

const router = express.Router();

const SHIPPING_RATES = {
  pickup: 0,
  store_courier: 1500,
  cargo: 2500,
};

function generateOrderCode(storeId) {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
  const ms = String(now.getTime()).slice(-4);
  return `ORD-${y}${m}${d}-${rand}${ms}-S${storeId}`;
}

// POST /api/orders/checkout (MySQL Transaction: split order per store_id, validate & decrement stock)
router.post('/checkout', requireAuth, async (req, res, next) => {
  if (req.user.role !== 'buyer') {
    return res.status(403).json({ message: 'Hanya akun Buyer yang dapat melakukan checkout.' });
  }

  const { shipping_address = '', store_options = {} } = req.body;
  if (!String(shipping_address).trim()) {
    return res.status(400).json({ message: 'Alamat pengiriman wajib diisi.' });
  }

  // Normalize store_options whether sent as object keyed by store_id or array
  const optionsMap = {};
  if (Array.isArray(store_options)) {
    for (const opt of store_options) {
      if (opt && opt.store_id) {
        optionsMap[String(opt.store_id)] = opt;
      }
    }
  } else if (store_options && typeof store_options === 'object') {
    for (const [k, v] of Object.entries(store_options)) {
      optionsMap[String(k)] = v;
    }
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    // Lock product rows in user's cart using FOR UPDATE
    const [cartRows] = await conn.query(
      `SELECT ci.id AS cart_item_id,
              ci.product_id,
              ci.quantity,
              p.name AS product_name,
              p.price,
              p.weight_kg,
              p.stock,
              p.store_id,
              s.store_name,
              s.status AS store_status,
              s.bank_name,
              s.bank_account_number,
              s.qris_image_url
       FROM cart_items ci
       JOIN products p ON p.id = ci.product_id
       JOIN stores s ON s.id = p.store_id
       WHERE ci.user_id = ?
       ORDER BY p.store_id ASC, p.id ASC
       FOR UPDATE`,
      [req.user.id]
    );

    if (cartRows.length === 0) {
      await conn.rollback();
      return res.status(400).json({ message: 'Keranjang belanja Anda masih kosong.' });
    }

    // Group items by store_id
    const grouped = new Map();
    for (const row of cartRows) {
      if (!grouped.has(row.store_id)) {
        grouped.set(row.store_id, {
          store_id: row.store_id,
          store_name: row.store_name,
          store_status: row.store_status,
          bank_name: row.bank_name,
          bank_account_number: row.bank_account_number,
          qris_image_url: row.qris_image_url,
          items: [],
        });
      }
      grouped.get(row.store_id).items.push(row);
    }

    const createdOrders = [];

    for (const [storeId, group] of grouped.entries()) {
      if (group.store_status !== 'active') {
        await conn.rollback();
        return res.status(400).json({
          message: `Toko "${group.store_name}" sedang dinonaktifkan. Hapus produknya dari keranjang sebelum checkout.`,
        });
      }

      const opt = optionsMap[String(storeId)] || {};
      const shippingMethod = opt.shipping_method;
      const paymentMethod = opt.payment_method;

      if (!['pickup', 'store_courier', 'cargo'].includes(shippingMethod)) {
        await conn.rollback();
        return res.status(400).json({
          message: `Metode pengiriman untuk toko "${group.store_name}" tidak valid.`,
        });
      }
      if (!['bank_transfer', 'qris'].includes(paymentMethod)) {
        await conn.rollback();
        return res.status(400).json({
          message: `Metode pembayaran untuk toko "${group.store_name}" tidak valid.`,
        });
      }

      if (paymentMethod === 'qris' && !group.qris_image_url) {
        await conn.rollback();
        return res.status(400).json({
          message: `Toko "${group.store_name}" belum mengunggah gambar QRIS. Silakan pilih Transfer Bank.`,
        });
      }
      if (paymentMethod === 'bank_transfer' && (!group.bank_name || !group.bank_account_number)) {
        await conn.rollback();
        return res.status(400).json({
          message: `Toko "${group.store_name}" belum mengatur rekening bank. Silakan pilih QRIS atau hubungi toko.`,
        });
      }

      let subtotal = 0;
      let totalWeightKg = 0;

      for (const item of group.items) {
        const qty = Number(item.quantity);
        const stock = Number(item.stock);
        const price = Number(item.price);
        const weightKg = Number(item.weight_kg);

        if (qty <= 0 || qty > stock) {
          await conn.rollback();
          return res.status(400).json({
            message: `Stok "${item.product_name}" tidak mencukupi (diminta ${qty}, tersedia ${stock}).`,
          });
        }

        subtotal += price * qty;
        totalWeightKg += weightKg * qty;
      }

      totalWeightKg = Number(totalWeightKg.toFixed(2));
      const shippingCost = Math.round(totalWeightKg * SHIPPING_RATES[shippingMethod]);
      const totalAmount = subtotal + shippingCost;
      const orderCode = generateOrderCode(storeId);

      const [orderRes] = await conn.query(
        `INSERT INTO orders
         (order_code, buyer_id, store_id, subtotal, shipping_method, shipping_cost, total_amount, shipping_address, payment_method, payment_status, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'unpaid', 'pending')`,
        [
          orderCode,
          req.user.id,
          storeId,
          subtotal,
          shippingMethod,
          shippingCost,
          totalAmount,
          String(shipping_address).trim(),
          paymentMethod,
        ]
      );

      const orderId = orderRes.insertId;

      for (const item of group.items) {
        await conn.query(
          'INSERT INTO order_items (order_id, product_id, quantity, price_at_purchase) VALUES (?, ?, ?, ?)',
          [orderId, item.product_id, item.quantity, item.price]
        );

        const [stockUpdate] = await conn.query(
          'UPDATE products SET stock = stock - ? WHERE id = ? AND stock >= ?',
          [item.quantity, item.product_id, item.quantity]
        );
        if (stockUpdate.affectedRows === 0) {
          await conn.rollback();
          return res.status(400).json({
            message: `Stok "${item.product_name}" berubah saat transaksi. Silakan coba lagi.`,
          });
        }
      }

      createdOrders.push({
        id: orderId,
        order_code: orderCode,
        store_id: storeId,
        store_name: group.store_name,
        subtotal,
        total_weight_kg: totalWeightKg,
        shipping_method: shippingMethod,
        shipping_cost: shippingCost,
        total_amount: totalAmount,
        payment_method: paymentMethod,
        payment_status: 'unpaid',
        status: 'pending',
      });
    }

    // Clear buyer's cart
    await conn.query('DELETE FROM cart_items WHERE user_id = ?', [req.user.id]);

    await conn.commit();

    res.status(201).json({
      message: `Checkout berhasil! ${createdOrders.length} pesanan terpisah telah dibuat.`,
      orders: createdOrders,
    });
  } catch (err) {
    await conn.rollback().catch(() => {});
    next(err);
  } finally {
    conn.release();
  }
});

// Helper to attach items & review flags to orders
async function attachOrderItems(orders, buyerIdForReviews = null) {
  if (orders.length === 0) return [];
  const orderIds = orders.map((o) => o.id);
  const placeholders = orderIds.map(() => '?').join(',');

  const [items] = await pool.query(
    `SELECT oi.id, oi.order_id, oi.product_id, oi.quantity, oi.price_at_purchase,
            p.name AS product_name, p.brand AS product_brand, p.weight_kg, p.image_url
     FROM order_items oi
     LEFT JOIN products p ON p.id = oi.product_id
     WHERE oi.order_id IN (${placeholders})
     ORDER BY oi.id ASC`,
    orderIds
  );

  let reviewedSet = new Set();
  if (buyerIdForReviews) {
    const [reviews] = await pool.query(
      `SELECT order_id, product_id FROM reviews
       WHERE buyer_id = ? AND order_id IN (${placeholders})`,
      [buyerIdForReviews, ...orderIds]
    );
    reviewedSet = new Set(reviews.map((r) => `${r.order_id}:${r.product_id}`));
  }

  const itemsByOrder = new Map();
  for (const it of items) {
    if (!itemsByOrder.has(it.order_id)) itemsByOrder.set(it.order_id, []);
    itemsByOrder.get(it.order_id).push({
      ...it,
      reviewed: buyerIdForReviews ? reviewedSet.has(`${it.order_id}:${it.product_id}`) : false,
    });
  }

  return orders.map((o) => {
    const orderItems = itemsByOrder.get(o.id) || [];
    const totalWeight = orderItems.reduce(
      (sum, it) => sum + Number(it.weight_kg || 0) * Number(it.quantity || 0),
      0
    );
    return {
      ...o,
      total_weight_kg: Number(totalWeight.toFixed(2)),
      items: orderItems,
    };
  });
}

// GET /api/orders/buyer (include store bank & QRIS details for easy payment)
router.get('/buyer', requireAuth, async (req, res, next) => {
  try {
    const [orders] = await pool.query(
      `SELECT o.*,
              s.store_name,
              s.city AS store_city,
              s.is_verified AS store_verified,
              s.whatsapp_number AS store_whatsapp,
              s.bank_name,
              s.bank_account_number,
              s.bank_account_holder,
              s.qris_image_url
       FROM orders o
       JOIN stores s ON s.id = o.store_id
       WHERE o.buyer_id = ?
       ORDER BY o.created_at DESC, o.id DESC`,
      [req.user.id]
    );

    const enriched = await attachOrderItems(orders, req.user.id);
    res.json({ orders: enriched });
  } catch (err) {
    next(err);
  }
});

// POST /api/orders/:id/payment-proof (buyer uploads payment proof -> waiting_verification)
router.post(
  '/:id/payment-proof',
  requireAuth,
  uploadPayment.single('payment_proof'),
  async (req, res, next) => {
    try {
      const orderId = Number(req.params.id);
      if (!Number.isInteger(orderId) || orderId <= 0) {
        return res.status(400).json({ message: 'ID pesanan tidak valid.' });
      }
      if (!req.file) {
        return res.status(400).json({ message: 'File foto bukti pembayaran wajib diunggah.' });
      }

      const [rows] = await pool.query(
        'SELECT * FROM orders WHERE id = ? AND buyer_id = ?',
        [orderId, req.user.id]
      );
      if (rows.length === 0) {
        return res.status(404).json({ message: 'Pesanan tidak ditemukan.' });
      }
      const order = rows[0];
      if (order.status === 'cancelled') {
        return res.status(400).json({ message: 'Pesanan yang sudah dibatalkan tidak dapat dibayar.' });
      }
      if (!['unpaid', 'rejected'].includes(order.payment_status)) {
        return res.status(400).json({
          message: 'Bukti pembayaran hanya dapat diunggah jika status masih belum dibayar atau ditolak.',
        });
      }

      const proofUrl = await saveUploadedImage(req.file, 'payments');
      await pool.query(
        `UPDATE orders
         SET payment_proof_url = ?, payment_status = 'waiting_verification'
         WHERE id = ?`,
        [proofUrl, orderId]
      );

      res.json({
        message: 'Bukti pembayaran berhasil diunggah. Menunggu verifikasi dari Seller.',
        payment_proof_url: proofUrl,
        payment_status: 'waiting_verification',
      });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/orders/seller
router.get('/seller', requireAuth, requireSeller, async (req, res, next) => {
  try {
    const [orders] = await pool.query(
      `SELECT o.*,
              u.name AS buyer_name,
              u.email AS buyer_email,
              u.phone AS buyer_phone
       FROM orders o
       JOIN users u ON u.id = o.buyer_id
       WHERE o.store_id = ?
       ORDER BY o.created_at DESC, o.id DESC`,
      [req.store.id]
    );

    const enriched = await attachOrderItems(orders);
    res.json({ orders: enriched });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/orders/:id/payment-verify (seller approves paid or rejects)
router.patch('/:id/payment-verify', requireAuth, requireSeller, async (req, res, next) => {
  try {
    const orderId = Number(req.params.id);
    const decision = req.body.payment_status || req.body.decision;

    if (!Number.isInteger(orderId) || orderId <= 0) {
      return res.status(400).json({ message: 'ID pesanan tidak valid.' });
    }
    if (!['paid', 'rejected'].includes(decision)) {
      return res.status(400).json({ message: 'Status verifikasi harus "paid" atau "rejected".' });
    }

    const [rows] = await pool.query(
      'SELECT * FROM orders WHERE id = ? AND store_id = ?',
      [orderId, req.store.id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Pesanan tidak ditemukan di toko Anda.' });
    }
    const order = rows[0];
    if (order.status === 'cancelled') {
      return res.status(400).json({ message: 'Pesanan sudah dibatalkan.' });
    }
    if (order.payment_status !== 'waiting_verification') {
      return res.status(400).json({
        message: 'Hanya pesanan dengan status menunggu verifikasi yang dapat diverifikasi.',
      });
    }

    await pool.query('UPDATE orders SET payment_status = ? WHERE id = ?', [decision, orderId]);

    res.json({
      message:
        decision === 'paid'
          ? 'Pembayaran berhasil diverifikasi (Lunas).'
          : 'Bukti pembayaran ditolak. Buyer dapat mengunggah ulang bukti baru.',
      payment_status: decision,
    });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/orders/:id/status (seller: pending->processed->shipped->completed/cancelled; buyer: confirm completed)
router.patch('/:id/status', requireAuth, async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const orderId = Number(req.params.id);
    const nextStatus = req.body.status;

    if (!Number.isInteger(orderId) || orderId <= 0) {
      return res.status(400).json({ message: 'ID pesanan tidak valid.' });
    }
    if (!['pending', 'processed', 'shipped', 'completed', 'cancelled'].includes(nextStatus)) {
      return res.status(400).json({ message: 'Status pesanan tidak valid.' });
    }

    await conn.beginTransaction();

    const [rows] = await conn.query('SELECT * FROM orders WHERE id = ? FOR UPDATE', [orderId]);
    if (rows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ message: 'Pesanan tidak ditemukan.' });
    }
    const order = rows[0];

    if (req.user.role === 'buyer') {
      if (order.buyer_id !== req.user.id) {
        await conn.rollback();
        return res.status(403).json({ message: 'Anda tidak berhak mengubah pesanan ini.' });
      }
      if (nextStatus !== 'completed') {
        await conn.rollback();
        return res.status(403).json({ message: 'Buyer hanya dapat mengonfirmasi pesanan selesai.' });
      }
      const canComplete =
        order.status === 'shipped' ||
        (order.status === 'processed' && order.shipping_method === 'pickup');
      if (!canComplete) {
        await conn.rollback();
        return res.status(400).json({
          message: 'Pesanan belum dikirim atau belum siap diselesaikan.',
        });
      }
    } else if (req.user.role === 'seller') {
      const [stores] = await conn.query('SELECT id FROM stores WHERE user_id = ?', [req.user.id]);
      if (stores.length === 0 || order.store_id !== stores[0].id) {
        await conn.rollback();
        return res.status(403).json({ message: 'Pesanan ini bukan milik toko Anda.' });
      }

      if (nextStatus === 'processed') {
        if (order.status !== 'pending') {
          await conn.rollback();
          return res.status(400).json({ message: 'Hanya pesanan pending yang dapat diproses.' });
        }
        if (order.payment_status !== 'paid') {
          await conn.rollback();
          return res.status(400).json({
            message: 'Verifikasi pembayaran (Lunas) terlebih dahulu sebelum memproses pesanan.',
          });
        }
      } else if (nextStatus === 'shipped') {
        if (order.status !== 'processed') {
          await conn.rollback();
          return res.status(400).json({ message: 'Pesanan harus berstatus diproses sebelum dikirim.' });
        }
      } else if (nextStatus === 'completed') {
        const validToComplete =
          order.status === 'shipped' ||
          (order.status === 'processed' && order.shipping_method === 'pickup');
        if (!validToComplete) {
          await conn.rollback();
          return res.status(400).json({
            message: 'Pesanan harus dikirim terlebih dahulu (atau diproses untuk ambil di toko) sebelum diselesaikan.',
          });
        }
      } else if (nextStatus === 'cancelled') {
        if (!['pending', 'processed'].includes(order.status)) {
          await conn.rollback();
          return res.status(400).json({
            message: 'Pesanan yang sudah dikirim atau selesai tidak dapat dibatalkan.',
          });
        }
        // Restore stock atomically
        const [items] = await conn.query(
          'SELECT product_id, quantity FROM order_items WHERE order_id = ?',
          [orderId]
        );
        for (const it of items) {
          if (it.product_id) {
            await conn.query('UPDATE products SET stock = stock + ? WHERE id = ?', [
              it.quantity,
              it.product_id,
            ]);
          }
        }
      } else {
        await conn.rollback();
        return res.status(400).json({ message: 'Transisi status pesanan tidak valid.' });
      }
    } else {
      await conn.rollback();
      return res.status(403).json({ message: 'Akses ditolak.' });
    }

    await conn.query('UPDATE orders SET status = ? WHERE id = ?', [nextStatus, orderId]);
    await conn.commit();

    res.json({
      message: `Status pesanan berhasil diubah menjadi "${nextStatus}".`,
      status: nextStatus,
    });
  } catch (err) {
    await conn.rollback().catch(() => {});
    next(err);
  } finally {
    conn.release();
  }
});

export default router;
