# TernakFeed — Marketplace Pakan Ternak Multi-Seller (Makale & Rantepao)

Aplikasi web e-commerce **Marketplace Pakan Ternak Multi-Seller** dengan 3 peran pengguna (**Buyer**, **Seller**, dan **Admin**) untuk wilayah layanan **Makale (Tana Toraja)** dan **Rantepao (Toraja Utara)**.

- **Live Website:** https://ternakfeed-web.vercel.app
- **Live API:** https://ternakfeed-api.vercel.app

## Fitur Utama

- **3 Peran Pengguna:**
  - **Buyer:** Pencarian & filter katalog pakan (kategori ternak, kota Makale/Rantepao, urutan harga), keranjang multi-seller, checkout otomatis terpisah per toko, perhitungan ongkir berbasis berat (`Ambil di Toko`, `Kurir Toko Rp 1.500/kg`, `Kargo Lokal Rp 2.500/kg`), pembayaran Transfer Bank Statis / QRIS Statis per toko, unggah bukti bayar, dan ulasan bintang.
  - **Seller:** Kelola profil toko (Makale/Rantepao), nomor WhatsApp, rekening bank statis & upload gambar QRIS statis mandiri, CRUD produk pakan (berat, nutrisi, tanggal kedaluwarsa, foto), verifikasi bukti pembayaran, dan manajemen status pengiriman.
  - **Admin:** Dashboard statistik platform, verifikasi/suspend toko, CRUD kategori pakan, moderasi produk, dan pemantauan seluruh pesanan lintas toko.
- **Tech Stack:**
  - **Frontend:** React (Vite), React Router DOM, Tailwind CSS, Axios, Lucide React
  - **Backend:** Node.js, Express.js (ESM), `mysql2/promise`, `bcryptjs`, `jsonwebtoken`, `multer`, `@vercel/blob`
  - **Database & Storage:** MySQL / TiDB Cloud Serverless & Vercel Blob

## Struktur Folder

```text
.
├── backend/         # Express.js REST API, schema.sql, seed.js, vercel.json
└── frontend/        # React + Vite + Tailwind CSS SPA, vercel.json
```

## Cara Menjalankan di Lokal

### 1. Setup Backend
```bash
cd backend
npm install
cp .env.example .env
# Sesuaikan konfigurasi DB_* di backend/.env dengan MySQL lokal Anda
npm run seed
npm start
```
Backend berjalan di `http://localhost:5000`.

### 2. Setup Frontend
```bash
cd frontend
npm install
npm run dev
```
Frontend berjalan di `http://localhost:5173`.

## Akun Demo (Hasil Seeder)

| Peran | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@pakanmarket.id` | `Admin123!` |
| **Seller 1 (Makale • Terverifikasi)** | `seller.jaya@pakanmarket.id` | `Seller123!` |
| **Seller 2 (Rantepao)** | `seller.makmur@pakanmarket.id` | `Seller123!` |
| **Buyer** | `buyer.budi@pakanmarket.id` | `Buyer123!` |
