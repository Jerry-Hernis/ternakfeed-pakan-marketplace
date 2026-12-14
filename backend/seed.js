import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import { fileURLToPath } from 'url';
import mysql from 'mysql2/promise';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import { put } from '@vercel/blob';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '.env') });

// Minimal pure-JS PNG encoder (RGB, 8-bit) for crisp local placeholder images
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePNG(width, height, getPixel) {
  const raw = Buffer.alloc(height * (1 + width * 3));
  for (let y = 0; y < height; y++) {
    const rowStart = y * (1 + width * 3);
    raw[rowStart] = 0; // filter none
    for (let x = 0; x < width; x++) {
      const [r, g, b] = getPixel(x, y, width, height);
      const idx = rowStart + 1 + x * 3;
      raw[idx] = r;
      raw[idx + 1] = g;
      raw[idx + 2] = b;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // color type RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const idat = zlib.deflateSync(raw);
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([
    sig,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function generateQrisPng(filepath, seedNum, accentColor) {
  const size = 260;
  const grid = 25;
  const margin = 30;
  const cell = Math.floor((size - margin * 2) / grid);

  const isFinder = (gx, gy, ox, oy) => {
    const dx = gx - ox;
    const dy = gy - oy;
    if (dx < 0 || dy < 0 || dx >= 7 || dy >= 7) return null;
    if (dx === 0 || dx === 6 || dy === 0 || dy === 6) return true;
    if (dx >= 2 && dx <= 4 && dy >= 2 && dy <= 4) return true;
    return false;
  };

  const buf = encodePNG(size, size, (x, y) => {
    // Top red/green QRIS header strip
    if (y < 14) return accentColor;
    if (y >= size - 10) return accentColor;
    const gx = Math.floor((x - margin) / cell);
    const gy = Math.floor((y - margin) / cell);
    if (gx < 0 || gy < 0 || gx >= grid || gy >= grid) return [255, 255, 255];

    const f1 = isFinder(gx, gy, 0, 0);
    if (f1 !== null) return f1 ? [20, 25, 30] : [255, 255, 255];
    const f2 = isFinder(gx, gy, grid - 7, 0);
    if (f2 !== null) return f2 ? [20, 25, 30] : [255, 255, 255];
    const f3 = isFinder(gx, gy, 0, grid - 7);
    if (f3 !== null) return f3 ? [20, 25, 30] : [255, 255, 255];

    // Center accent badge
    if (gx >= 10 && gx <= 14 && gy >= 10 && gy <= 14) {
      if (gx === 10 || gx === 14 || gy === 10 || gy === 14) return [255, 255, 255];
      return accentColor;
    }

    // Deterministic pseudo-random QR modules
    const hash = ((gx * 73856093) ^ (gy * 19349663) ^ (seedNum * 83492791)) >>> 0;
    return hash % 3 !== 0 ? [20, 25, 30] : [255, 255, 255];
  });

  fs.mkdirSync(path.dirname(filepath), { recursive: true });
  fs.writeFileSync(filepath, buf);
}

function generateProductPng(filepath, bgTop, bgBottom, bagColor, stripeColor) {
  const w = 400;
  const h = 300;
  const buf = encodePNG(w, h, (x, y) => {
    const t = y / h;
    // Soft background gradient
    let r = Math.round(bgTop[0] * (1 - t) + bgBottom[0] * t);
    let g = Math.round(bgTop[1] * (1 - t) + bgBottom[1] * t);
    let b = Math.round(bgTop[2] * (1 - t) + bgBottom[2] * t);

    // Subtle ground shadow
    const sdx = (x - w / 2) / 95;
    const sdy = (y - 255) / 14;
    if (sdx * sdx + sdy * sdy < 1) {
      return [Math.max(0, r - 35), Math.max(0, g - 35), Math.max(0, b - 35)];
    }

    // Feed sack silhouette
    const bx = x - w / 2;
    const topY = 58;
    const botY = 248;
    const halfW = 72 + Math.sin(((y - topY) / (botY - topY)) * Math.PI) * 14;
    if (y >= topY && y <= botY && Math.abs(bx) <= halfW) {
      // Top crimped seal
      if (y < topY + 14) {
        return [
          Math.max(0, bagColor[0] - 28),
          Math.max(0, bagColor[1] - 28),
          Math.max(0, bagColor[2] - 28),
        ];
      }
      // Label band in middle
      if (y >= 115 && y <= 185 && Math.abs(bx) <= halfW - 10) {
        if (y >= 125 && y <= 142) return stripeColor;
        return [252, 250, 245];
      }
      // Slight 3D shading across sack
      const shade = Math.round((bx / halfW) * 18);
      return [
        Math.min(255, Math.max(0, bagColor[0] - shade)),
        Math.min(255, Math.max(0, bagColor[1] - shade)),
        Math.min(255, Math.max(0, bagColor[2] - shade)),
      ];
    }

    // Decorative grain/pellet dots on bottom left & right
    const dots = [
      [115, 244, 6],
      [129, 250, 5],
      [104, 252, 5],
      [285, 245, 6],
      [298, 251, 5],
    ];
    for (const [cx, cy, rad] of dots) {
      if ((x - cx) ** 2 + (y - cy) ** 2 <= rad * rad) {
        return stripeColor;
      }
    }

    return [r, g, b];
  });

  fs.mkdirSync(path.dirname(filepath), { recursive: true });
  fs.writeFileSync(filepath, buf);
}

async function resolveSeedAsset(localPath, blobPath, fallbackUrl, contentType) {
  if (process.env.BLOB_READ_WRITE_TOKEN && fs.existsSync(localPath)) {
    const buffer = fs.readFileSync(localPath);
    const blob = await put(blobPath, buffer, {
      access: 'public',
      contentType,
      addRandomSuffix: false,
      allowOverwrite: true,
      token: process.env.BLOB_READ_WRITE_TOKEN,
    });
    return blob.url;
  }
  return fallbackUrl;
}

async function seed() {
  const schemaPath = path.join(__dirname, 'schema.sql');
  const schemaSql = fs.readFileSync(schemaPath, 'utf8');
  const useSsl = String(process.env.DB_SSL || '').toLowerCase() === 'true';

  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    ssl: useSsl ? { minVersion: 'TLSv1.2', rejectUnauthorized: false } : undefined,
    multipleStatements: true,
  });

  try {
    console.log('Executing schema.sql...');
    await conn.query(schemaSql);
    await conn.query(`USE \`${process.env.DB_NAME || 'pakan_marketplace'}\``);

    // Ensure upload folders exist and generate valid placeholder PNGs
    const qrisDir = path.join(__dirname, 'uploads', 'qris');
    const prodDir = path.join(__dirname, 'uploads', 'products');
    const payDir = path.join(__dirname, 'uploads', 'payments');
    fs.mkdirSync(qrisDir, { recursive: true });
    fs.mkdirSync(prodDir, { recursive: true });
    fs.mkdirSync(payDir, { recursive: true });

    generateQrisPng(path.join(qrisDir, 'qris-agro-jaya.png'), 101, [45, 118, 42]);
    generateQrisPng(path.join(qrisDir, 'qris-ternak-makmur.png'), 202, [171, 118, 57]);

    generateProductPng(
      path.join(prodDir, 'broiler-starter.png'),
      [235, 247, 232],
      [212, 236, 207],
      [226, 179, 92],
      [45, 118, 42]
    );
    generateProductPng(
      path.join(prodDir, 'layer-pro.png'),
      [250, 243, 230],
      [238, 221, 194],
      [204, 126, 62],
      [146, 94, 44]
    );
    generateProductPng(
      path.join(prodDir, 'sapi-konsentrat.png'),
      [238, 242, 235],
      [215, 225, 210],
      [78, 122, 66],
      [171, 118, 57]
    );
    generateProductPng(
      path.join(prodDir, 'pelet-ikan.png'),
      [229, 244, 248],
      [198, 228, 238],
      [48, 118, 152],
      [214, 154, 52]
    );
    generateProductPng(
      path.join(prodDir, 'silase-kambing.png'),
      [236, 246, 232],
      [206, 230, 198],
      [58, 134, 64],
      [118, 72, 37]
    );
    generateProductPng(
      path.join(prodDir, 'premix-vitamin.png'),
      [252, 245, 235],
      [242, 225, 202],
      [182, 92, 48],
      [45, 118, 42]
    );

    // 1. Seed 4 categories
    const categories = [
      { name: 'Pakan Unggas', slug: 'pakan-unggas' },
      { name: 'Pakan Ruminansia', slug: 'pakan-ruminansia' },
      { name: 'Pakan Ikan & Akuakultur', slug: 'pakan-ikan-akuakultur' },
      { name: 'Konsentrat & Suplemen', slug: 'konsentrat-suplemen' },
    ];

    for (const cat of categories) {
      await conn.query(
        'INSERT INTO categories (name, slug) VALUES (?, ?) ON DUPLICATE KEY UPDATE name = VALUES(name)',
        [cat.name, cat.slug]
      );
    }

    const [catRows] = await conn.query('SELECT id, slug FROM categories');
    const catMap = Object.fromEntries(catRows.map((c) => [c.slug, c.id]));

    // 2. Seed users (Admin, 2 Sellers, 1 Buyer)
    const adminHash = await bcrypt.hash('Admin123!', 10);
    const sellerHash = await bcrypt.hash('Seller123!', 10);
    const buyerHash = await bcrypt.hash('Buyer123!', 10);

    const upsertUser = async ({ name, email, password_hash, role, phone, address }) => {
      const [existing] = await conn.query('SELECT id FROM users WHERE email = ?', [email]);
      if (existing.length > 0) return existing[0].id;
      const [res] = await conn.query(
        'INSERT INTO users (name, email, password_hash, role, phone, address) VALUES (?, ?, ?, ?, ?, ?)',
        [name, email, password_hash, role, phone, address]
      );
      return res.insertId;
    };

    await upsertUser({
      name: 'Administrator TernakFeed',
      email: 'admin@pakanmarket.id',
      password_hash: adminHash,
      role: 'admin',
      phone: '081100000001',
      address: 'Kantor Pusat TernakFeed, Jakarta Selatan',
    });

    const seller1UserId = await upsertUser({
      name: 'Hendra Wijaya',
      email: 'seller.jaya@pakanmarket.id',
      password_hash: sellerHash,
      role: 'seller',
      phone: '081234567801',
      address: 'Jl. Pongtiku No. 45, Kec. Makale, Kab. Tana Toraja',
    });

    const seller2UserId = await upsertUser({
      name: 'Siti Rahmawati',
      email: 'seller.makmur@pakanmarket.id',
      password_hash: sellerHash,
      role: 'seller',
      phone: '085678901202',
      address: 'Jl. Ahmad Yani No. 88, Kec. Rantepao, Kab. Toraja Utara',
    });

    const buyerUserId = await upsertUser({
      name: 'Budi Santoso',
      email: 'buyer.budi@pakanmarket.id',
      password_hash: buyerHash,
      role: 'buyer',
      phone: '081398765432',
      address: 'Jl. Nusantara No. 18, Kec. Makale, Kab. Tana Toraja',
    });

    const qris1Url = await resolveSeedAsset(
      path.join(qrisDir, 'qris-agro-jaya.png'),
      'seed/qris-agro-jaya.png',
      '/uploads/qris/qris-agro-jaya.png',
      'image/png'
    );
    const qris2Url = await resolveSeedAsset(
      path.join(qrisDir, 'qris-ternak-makmur.png'),
      'seed/qris-ternak-makmur.png',
      '/uploads/qris/qris-ternak-makmur.png',
      'image/png'
    );

    // 3. Seed stores (khusus wilayah Makale & Rantepao)
    const upsertStore = async (store) => {
      const [existing] = await conn.query('SELECT id FROM stores WHERE user_id = ?', [store.user_id]);
      if (existing.length > 0) {
        await conn.query(
          'UPDATE stores SET city = ?, description = ?, qris_image_url = ? WHERE id = ?',
          [store.city, store.description, store.qris_image_url, existing[0].id]
        );
        return existing[0].id;
      }
      const [res] = await conn.query(
        `INSERT INTO stores
         (user_id, store_name, city, description, whatsapp_number, bank_name, bank_account_number, bank_account_holder, qris_image_url, is_verified, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          store.user_id,
          store.store_name,
          store.city,
          store.description,
          store.whatsapp_number,
          store.bank_name,
          store.bank_account_number,
          store.bank_account_holder,
          store.qris_image_url,
          store.is_verified,
          store.status,
        ]
      );
      return res.insertId;
    };

    const store1Id = await upsertStore({
      user_id: seller1UserId,
      store_name: 'CV Agro Pakan Jaya',
      city: 'Makale',
      description:
        'Distributor resmi pakan ayam broiler, petelur, dan konsentrat sapi potong di Makale, Tana Toraja. Stok selalu segar dan pengiriman cepat ke seluruh wilayah Makale & Rantepao.',
      whatsapp_number: '6281234567801',
      bank_name: 'BCA',
      bank_account_number: '1234567890',
      bank_account_holder: 'CV Agro Pakan Jaya',
      qris_image_url: qris1Url,
      is_verified: true,
      status: 'active',
    });

    const store2Id = await upsertStore({
      user_id: seller2UserId,
      store_name: 'UD Ternak Makmur Sentosa',
      city: 'Rantepao',
      description:
        'Pusat pelet ikan apung protein tinggi, silase fermentasi ternak, serta premix vitamin di Rantepao, Toraja Utara untuk peternakan lokal yang produktif.',
      whatsapp_number: '6285678901202',
      bank_name: 'BRI',
      bank_account_number: '098765432101234',
      bank_account_holder: 'UD Ternak Makmur Sentosa',
      qris_image_url: qris2Url,
      is_verified: false,
      status: 'active',
    });

    const prodImg = async (baseName) => {
      const jpgPath = path.join(prodDir, `${baseName}.jpg`);
      if (fs.existsSync(jpgPath)) {
        return resolveSeedAsset(
          jpgPath,
          `seed/${baseName}.jpg`,
          `/uploads/products/${baseName}.jpg`,
          'image/jpeg'
        );
      }
      return resolveSeedAsset(
        path.join(prodDir, `${baseName}.png`),
        `seed/${baseName}.png`,
        `/uploads/products/${baseName}.png`,
        'image/png'
      );
    };

    // 4. Seed products
    const products = [
      {
        store_id: store1Id,
        category_id: catMap['pakan-unggas'],
        name: 'BR-1 Starter Ayam Broiler 50kg',
        brand: 'Charoen Pokphand',
        description:
          'Pakan crumble lengkap untuk anak ayam pedaging (broiler) umur 1-21 hari. Diformulasikan untuk mempercepat pertumbuhan bobot awal dan menekan FCR.',
        nutrition_info: 'Protein Kasar 21-23%, Lemak Min 5%, Energi 3000 kkal/kg',
        expired_date: '2027-06-30',
        price: 465000,
        weight_kg: 50.0,
        stock: 40,
        image_url: await prodImg('broiler-starter'),
      },
      {
        store_id: store1Id,
        category_id: catMap['pakan-unggas'],
        name: 'Layer Pro Pakan Ayam Petelur 25kg',
        brand: 'Japfa Comfeed',
        description:
          'Pakan masa produksi untuk ayam petelur agar cangkang kuat, kuning telur cerah, dan puncak produksi terjaga stabil.',
        nutrition_info: 'Protein Kasar 17.5%, Kalsium 3.8%, Fosfor 0.65%',
        expired_date: '2027-05-15',
        price: 215000,
        weight_kg: 25.0,
        stock: 65,
        image_url: await prodImg('layer-pro'),
      },
      {
        store_id: store1Id,
        category_id: catMap['konsentrat-suplemen'],
        name: 'Konsentrat Sapi Potong Super Beef 50kg',
        brand: 'Sari Pakan Nusantara',
        description:
          'Konsentrat penggemukan sapi potong dan sapi perah dengan kecernaan tinggi untuk menaikkan ADG (Average Daily Gain).',
        nutrition_info: 'Protein Kasar 18%, TDN 72%, Mineral Makro & Mikro',
        expired_date: '2027-08-20',
        price: 340000,
        weight_kg: 50.0,
        stock: 30,
        image_url: await prodImg('sapi-konsentrat'),
      },
      {
        store_id: store2Id,
        category_id: catMap['pakan-ikan-akuakultur'],
        name: 'Pelet Apung Lele & Nila Hi-Pro 30kg',
        brand: 'Matahari Sakti',
        description:
          'Pelet ikan terapung ukuran 2mm-3mm dengan aroma atraktan kuat, tidak mudah hancur di air, menjaga kualitas air kolam tetap jernih.',
        nutrition_info: 'Protein Kasar 32%, Lemak 6%, Serat Kasar Maks 5%',
        expired_date: '2027-07-10',
        price: 355000,
        weight_kg: 30.0,
        stock: 50,
        image_url: await prodImg('pelet-ikan'),
      },
      {
        store_id: store2Id,
        category_id: catMap['pakan-ruminansia'],
        name: 'Silase Rumput Odot & Fermentasi Kambing 20kg',
        brand: 'Makmur Feed',
        description:
          'Pakan hijauan fermentasi anaerob siap saji berbahan rumput odot pilihan, molases, dan probiotik alami. Praktis tanpa ngarit setiap hari.',
        nutrition_info: 'Protein Kasar 14%, Serat Kasar 22%, Probiotik Aktif',
        expired_date: '2027-04-01',
        price: 85000,
        weight_kg: 20.0,
        stock: 80,
        image_url: await prodImg('silase-kambing'),
      },
      {
        store_id: store2Id,
        category_id: catMap['konsentrat-suplemen'],
        name: 'Premix Vitamin & Mineral Ternak 5kg',
        brand: 'VetAgro Plus',
        description:
          'Suplemen multivitamin, asam amino esensial, dan trace mineral untuk meningkatkan daya tahan tubuh serta nafsu makan unggas dan ruminansia.',
        nutrition_info: 'Vit A, D3, E, B-Kompleks, Lysine, Methionine & Zn',
        expired_date: '2027-11-30',
        price: 125000,
        weight_kg: 5.0,
        stock: 100,
        image_url: await prodImg('premix-vitamin'),
      },
    ];

    const insertedProductIds = [];
    for (const p of products) {
      const [existing] = await conn.query(
        'SELECT id FROM products WHERE store_id = ? AND name = ?',
        [p.store_id, p.name]
      );
      if (existing.length > 0) {
        if (process.env.BLOB_READ_WRITE_TOKEN && p.image_url) {
          await conn.query('UPDATE products SET image_url = ? WHERE id = ?', [
            p.image_url,
            existing[0].id,
          ]);
        }
        insertedProductIds.push(existing[0].id);
        continue;
      }
      const [res] = await conn.query(
        `INSERT INTO products
         (store_id, category_id, name, brand, description, nutrition_info, expired_date, price, weight_kg, stock, image_url)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          p.store_id,
          p.category_id,
          p.name,
          p.brand,
          p.description,
          p.nutrition_info,
          p.expired_date,
          p.price,
          p.weight_kg,
          p.stock,
          p.image_url,
        ]
      );
      insertedProductIds.push(res.insertId);
    }

    // 5. Seed 1 completed order + review so initial catalog displays live ratings
    const [existingOrder] = await conn.query(
      'SELECT id FROM orders WHERE order_code = ?',
      ['ORD-SEED-20260001']
    );
    if (existingOrder.length === 0 && insertedProductIds.length >= 4) {
      const [ordRes] = await conn.query(
        `INSERT INTO orders
         (order_code, buyer_id, store_id, subtotal, shipping_method, shipping_cost, total_amount, shipping_address, payment_method, payment_status, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          'ORD-SEED-20260001',
          buyerUserId,
          store1Id,
          465000,
          'store_courier',
          75000,
          540000,
          'Jl. Peternakan Raya No. 18, Kec. Garum, Kab. Blitar, Jawa Timur',
          'bank_transfer',
          'paid',
          'completed',
        ]
      );
      const orderId = ordRes.insertId;
      await conn.query(
        'INSERT INTO order_items (order_id, product_id, quantity, price_at_purchase) VALUES (?, ?, ?, ?)',
        [orderId, insertedProductIds[0], 1, 465000]
      );
      await conn.query(
        `INSERT INTO reviews (order_id, product_id, buyer_id, rating, comment)
         VALUES (?, ?, ?, ?, ?)`,
        [
          orderId,
          insertedProductIds[0],
          buyerUserId,
          5,
          'Pakan sangat segar, kemasan karung utuh tidak sobek, dan pengiriman kurir toko sampai tepat waktu. Ayam broiler lahap makan!',
        ]
      );
    }

    // Ensure any remaining stores outside Makale/Rantepao are normalized
    await conn.query("UPDATE stores SET city = 'Makale' WHERE city NOT IN ('Makale', 'Rantepao')");

    // Seed additional sample completed reviews for Landing Page testimonials
    const [existingOrder2] = await conn.query(
      'SELECT id FROM orders WHERE order_code = ?',
      ['ORD-SEED-20260002']
    );
    if (existingOrder2.length === 0 && insertedProductIds.length >= 5) {
      const [ordRes2] = await conn.query(
        `INSERT INTO orders
         (order_code, buyer_id, store_id, subtotal, shipping_method, shipping_cost, total_amount, shipping_address, payment_method, payment_status, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          'ORD-SEED-20260002',
          buyerUserId,
          store2Id,
          440000,
          'store_courier',
          75000,
          515000,
          'Jl. Nusantara No. 18, Kec. Makale, Kab. Tana Toraja',
          'qris',
          'paid',
          'completed',
        ]
      );
      const orderId2 = ordRes2.insertId;
      await conn.query(
        'INSERT INTO order_items (order_id, product_id, quantity, price_at_purchase) VALUES (?, ?, ?, ?), (?, ?, ?, ?)',
        [orderId2, insertedProductIds[3], 1, 355000, orderId2, insertedProductIds[4], 1, 85000]
      );
      await conn.query(
        `INSERT INTO reviews (order_id, product_id, buyer_id, rating, comment)
         VALUES (?, ?, ?, ?, ?), (?, ?, ?, ?, ?)`,
        [
          orderId2,
          insertedProductIds[3],
          buyerUserId,
          5,
          'Pelet apung sangat disukai ikan nila dan tidak membuat air kolam keruh. Pembayaran via QRIS toko sangat praktis.',
          orderId2,
          insertedProductIds[4],
          buyerUserId,
          5,
          'Silase fermentasi aromanya wangi segar, kambing langsung lahap. Sangat membantu peternak di wilayah Rantepao & Makale.',
        ]
      );
    }

    console.log('Seed completed successfully!');
    console.log('Demo accounts:');
    console.log('  Admin  : admin@pakanmarket.id / Admin123!');
    console.log('  Seller1: seller.jaya@pakanmarket.id / Seller123! (Verified - Makale)');
    console.log('  Seller2: seller.makmur@pakanmarket.id / Seller123! (Unverified - Rantepao)');
    console.log('  Buyer  : buyer.budi@pakanmarket.id / Buyer123!');
  } finally {
    await conn.end();
  }
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
