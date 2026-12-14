import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import multer from 'multer';
import { put } from '@vercel/blob';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const EXT_MAP = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};
const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2 MB

function createUploader() {
  const storage = multer.memoryStorage();

  const fileFilter = (_req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      const err = new Error('Format gambar harus JPG, PNG, atau WEBP.');
      err.statusCode = 400;
      return cb(err, false);
    }
    cb(null, true);
  };

  const uploader = multer({
    storage,
    fileFilter,
    limits: { fileSize: MAX_FILE_SIZE },
  });

  return {
    single: (fieldName) => (req, res, next) => {
      uploader.single(fieldName)(req, res, (err) => {
        if (!err) return next();
        if (err instanceof multer.MulterError) {
          if (err.code === 'LIMIT_FILE_SIZE') {
            return res.status(400).json({ message: 'Ukuran gambar maksimal 2 MB.' });
          }
          return res.status(400).json({ message: `Upload gagal: ${err.message}` });
        }
        return res
          .status(err.statusCode || 400)
          .json({ message: err.message || 'Upload file tidak valid.' });
      });
    },
  };
}

export async function saveUploadedImage(file, subfolder) {
  if (!file) return null;

  const ext = EXT_MAP[file.mimetype] || path.extname(file.originalname || '').toLowerCase() || '.png';
  const uniqueName = `${subfolder}-${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`;

  // Upload to Vercel Blob when token is available (production / Vercel)
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const blob = await put(`${subfolder}/${uniqueName}`, file.buffer, {
      access: 'public',
      contentType: file.mimetype,
      token: process.env.BLOB_READ_WRITE_TOKEN,
    });
    return blob.url;
  }

  // On Vercel serverless, local disk is read-only/ephemeral
  if (process.env.VERCEL) {
    const err = new Error('Konfigurasi BLOB_READ_WRITE_TOKEN belum diatur di server.');
    err.statusCode = 500;
    throw err;
  }

  // Local development fallback
  const destDir = path.join(__dirname, '..', 'uploads', subfolder);
  fs.mkdirSync(destDir, { recursive: true });
  fs.writeFileSync(path.join(destDir, uniqueName), file.buffer);
  return `/uploads/${subfolder}/${uniqueName}`;
}

export const uploadProduct = createUploader();
export const uploadQris = createUploader();
export const uploadPayment = createUploader();
