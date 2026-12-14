import jwt from 'jsonwebtoken';
import pool from '../config/db.js';

export async function requireAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Autentikasi diperlukan. Silakan login terlebih dahulu.' });
    }
    const token = authHeader.slice(7).trim();
    const payload = jwt.verify(token, process.env.JWT_SECRET);

    const [rows] = await pool.query(
      'SELECT id, name, email, role, phone, address, created_at FROM users WHERE id = ?',
      [payload.id]
    );
    if (rows.length === 0) {
      return res.status(401).json({ message: 'Akun tidak ditemukan atau sudah dihapus.' });
    }
    req.user = rows[0];
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Token tidak valid atau sudah kedaluwarsa.' });
  }
}

export async function requireSeller(req, res, next) {
  try {
    if (!req.user || req.user.role !== 'seller') {
      return res.status(403).json({ message: 'Akses ditolak. Fitur ini khusus untuk Seller.' });
    }
    const [stores] = await pool.query('SELECT * FROM stores WHERE user_id = ?', [req.user.id]);
    if (stores.length === 0) {
      return res.status(404).json({ message: 'Data toko untuk akun seller ini tidak ditemukan.' });
    }
    req.store = stores[0];
    next();
  } catch (err) {
    next(err);
  }
}

export function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Akses ditolak. Fitur ini khusus untuk Admin.' });
  }
  next();
}
