import axios from 'axios';

const RAW_API_URL = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
const API_BASE_URL = RAW_API_URL
  ? RAW_API_URL.endsWith('/api')
    ? RAW_API_URL
    : `${RAW_API_URL}/api`
  : '/api';
const BACKEND_ORIGIN = RAW_API_URL ? RAW_API_URL.replace(/\/api$/, '') : '';

const api = axios.create({
  baseURL: API_BASE_URL,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('ternakfeed_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export function formatRupiah(amount) {
  const num = Number(amount || 0);
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatDate(dateStr) {
  if (!dateStr) return '-';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return String(dateStr);
  return d.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateInput(dateStr) {
  if (!dateStr) return '';
  const str = String(dateStr);
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) return str.slice(0, 10);
  const d = new Date(str);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().slice(0, 10);
}

export function assetUrl(url) {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('blob:')) {
    return url;
  }
  const normalized = url.startsWith('/') ? url : `/${url}`;
  if (normalized.startsWith('/uploads/') && BACKEND_ORIGIN) {
    return `${BACKEND_ORIGIN}${normalized}`;
  }
  return normalized;
}

export function buildWhatsAppUrl(phone, text = '') {
  if (!phone) return null;
  const clean = String(phone).replace(/[^0-9]/g, '');
  if (!clean) return null;
  const normalized = clean.startsWith('0') ? `62${clean.slice(1)}` : clean;
  const query = text ? `?text=${encodeURIComponent(text)}` : '';
  return `https://wa.me/${normalized}${query}`;
}

export const ALLOWED_CITIES = ['Makale', 'Rantepao'];

export const SHIPPING_LABELS = {
  pickup: 'Ambil di Toko (Rp 0)',
  store_courier: 'Kurir Toko (Rp 1.500/kg)',
  cargo: 'Kargo Lokal (Rp 2.500/kg)',
};

export const PAYMENT_METHOD_LABELS = {
  bank_transfer: 'Transfer Bank Statis',
  qris: 'QRIS Statis',
};

export const PAYMENT_STATUS_META = {
  unpaid: { label: 'Belum Dibayar', cls: 'bg-amber-100 text-amber-800 border-amber-200' },
  waiting_verification: {
    label: 'Menunggu Verifikasi',
    cls: 'bg-sky-100 text-sky-800 border-sky-200',
  },
  paid: { label: 'Lunas', cls: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  rejected: { label: 'Bukti Ditolak', cls: 'bg-rose-100 text-rose-800 border-rose-200' },
};

export const ORDER_STATUS_META = {
  pending: { label: 'Menunggu', cls: 'bg-slate-100 text-slate-700 border-slate-200' },
  processed: { label: 'Diproses', cls: 'bg-indigo-100 text-indigo-800 border-indigo-200' },
  shipped: { label: 'Dikirim', cls: 'bg-cyan-100 text-cyan-800 border-cyan-200' },
  completed: { label: 'Selesai', cls: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  cancelled: { label: 'Dibatalkan', cls: 'bg-rose-100 text-rose-800 border-rose-200' },
};

export default api;
