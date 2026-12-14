import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import pool from '../config/db.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();
const ALLOWED_CITIES = ['Makale', 'Rantepao'];

function signToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

// POST /api/auth/register (hanya buyer atau seller)
router.post('/register', async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const {
      name,
      email,
      password,
      role = 'buyer',
      phone = '',
      address = '',
      store_name = '',
      city = '',
      whatsapp_number = '',
      description = '',
    } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ message: 'Nama lengkap wajib diisi.' });
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return res.status(400).json({ message: 'Format email tidak valid.' });
    }
    if (!password || password.length < 6) {
      return res.status(400).json({ message: 'Password minimal 6 karakter.' });
    }
    if (!['buyer', 'seller'].includes(role)) {
      return res.status(400).json({ message: 'Peran registrasi hanya boleh buyer atau seller.' });
    }
    if (role === 'seller') {
      if (!store_name.trim() || !city.trim() || !whatsapp_number.trim()) {
        return res.status(400).json({
          message: 'Untuk akun Seller, Nama Toko, Kota, dan Nomor WhatsApp wajib diisi.',
        });
      }
      if (!ALLOWED_CITIES.includes(city.trim())) {
        return res.status(400).json({
          message: 'Kota toko hanya mendukung wilayah Makale atau Rantepao.',
        });
      }
    }

    const normalizedEmail = email.trim().toLowerCase();
    const [existing] = await conn.query('SELECT id FROM users WHERE email = ?', [normalizedEmail]);
    if (existing.length > 0) {
      return res.status(409).json({ message: 'Email sudah terdaftar. Silakan gunakan email lain.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    await conn.beginTransaction();

    const [userRes] = await conn.query(
      'INSERT INTO users (name, email, password_hash, role, phone, address) VALUES (?, ?, ?, ?, ?, ?)',
      [name.trim(), normalizedEmail, passwordHash, role, phone.trim() || null, address.trim() || null]
    );
    const userId = userRes.insertId;

    let store = null;
    if (role === 'seller') {
      const cleanWa = whatsapp_number.replace(/[^0-9]/g, '');
      const normalizedWa = cleanWa.startsWith('0') ? `62${cleanWa.slice(1)}` : cleanWa;
      const [storeRes] = await conn.query(
        `INSERT INTO stores (user_id, store_name, city, description, whatsapp_number)
         VALUES (?, ?, ?, ?, ?)`,
        [userId, store_name.trim(), city.trim(), description.trim() || null, normalizedWa]
      );
      const [storeRows] = await conn.query('SELECT * FROM stores WHERE id = ?', [storeRes.insertId]);
      store = storeRows[0];
    }

    await conn.commit();

    const user = {
      id: userId,
      name: name.trim(),
      email: normalizedEmail,
      role,
      phone: phone.trim() || null,
      address: address.trim() || null,
    };

    const token = signToken(user);
    return res.status(201).json({
      message: 'Registrasi berhasil.',
      token,
      user,
      store,
    });
  } catch (err) {
    await conn.rollback().catch(() => {});
    next(err);
  } finally {
    conn.release();
  }
});

// POST /api/auth/login
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email dan password wajib diisi.' });
    }

    const [rows] = await pool.query('SELECT * FROM users WHERE email = ?', [
      email.trim().toLowerCase(),
    ]);
    if (rows.length === 0) {
      return res.status(401).json({ message: 'Email atau password salah.' });
    }

    const userRow = rows[0];
    const valid = await bcrypt.compare(password, userRow.password_hash);
    if (!valid) {
      return res.status(401).json({ message: 'Email atau password salah.' });
    }

    let store = null;
    if (userRow.role === 'seller') {
      const [stores] = await pool.query('SELECT * FROM stores WHERE user_id = ?', [userRow.id]);
      store = stores[0] || null;
    }

    const user = {
      id: userRow.id,
      name: userRow.name,
      email: userRow.email,
      role: userRow.role,
      phone: userRow.phone,
      address: userRow.address,
      created_at: userRow.created_at,
    };

    const token = signToken(user);
    return res.json({
      message: 'Login berhasil.',
      token,
      user,
      store,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/auth/me
router.get('/me', requireAuth, async (req, res, next) => {
  try {
    let store = null;
    if (req.user.role === 'seller') {
      const [stores] = await pool.query('SELECT * FROM stores WHERE user_id = ?', [req.user.id]);
      store = stores[0] || null;
    }
    return res.json({ user: req.user, store });
  } catch (err) {
    next(err);
  }
});

export default router;
