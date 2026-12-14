import path from 'path';
import { fileURLToPath } from 'url';
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '..', '.env') });

const useSsl = String(process.env.DB_SSL || '').toLowerCase() === 'true';

const pool = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'pakan_marketplace',
  ssl: useSsl ? { minVersion: 'TLSv1.2', rejectUnauthorized: false } : undefined,
  waitForConnections: true,
  connectionLimit: process.env.VERCEL ? 5 : 10,
  queueLimit: 0,
  decimalNumbers: true,
});

export default pool;
