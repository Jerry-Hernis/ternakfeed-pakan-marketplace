import { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ShoppingCart,
  Trash2,
  Store,
  BadgeCheck,
  MapPin,
  Scale,
  Truck,
  CreditCard,
  QrCode,
  AlertCircle,
  ArrowRight,
  Package,
  Sprout,
} from 'lucide-react';
import api, { assetUrl, formatRupiah } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function CartPage() {
  const { user, refreshCartCount } = useAuth();
  const navigate = useNavigate();

  const [stores, setStores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [storeOptions, setStoreOptions] = useState({});
  const [shippingAddress, setShippingAddress] = useState(user?.address || '');
  const [submitting, setSubmitting] = useState(false);

  const loadCart = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/cart');
      const grouped = data.stores || [];
      setStores(grouped);
      setStoreOptions((prev) => {
        const next = { ...prev };
        for (const g of grouped) {
          const sid = String(g.store_id);
          if (!next[sid]) {
            next[sid] = {
              shipping_method: 'store_courier',
              payment_method: g.has_bank_transfer
                ? 'bank_transfer'
                : g.has_qris
                  ? 'qris'
                  : 'bank_transfer',
            };
          }
        }
        return next;
      });
    } catch (err) {
      setError(err.response?.data?.message || 'Gagal memuat keranjang.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCart();
  }, [loadCart]);

  useEffect(() => {
    if (user?.address && !shippingAddress) {
      setShippingAddress(user.address);
    }
  }, [user?.address, shippingAddress]);

  const handleQtyChange = async (cartItemId, newQty) => {
    if (newQty < 1) return;
    setError('');
    try {
      await api.put(`/cart/${cartItemId}`, { quantity: newQty });
      await loadCart();
      await refreshCartCount('buyer');
    } catch (err) {
      setError(err.response?.data?.message || 'Gagal memperbarui jumlah.');
    }
  };

  const handleRemove = async (cartItemId) => {
    setError('');
    try {
      await api.delete(`/cart/${cartItemId}`);
      await loadCart();
      await refreshCartCount('buyer');
    } catch (err) {
      setError(err.response?.data?.message || 'Gagal menghapus item.');
    }
  };

  const setOption = (storeId, key, value) => {
    const sid = String(storeId);
    setStoreOptions((prev) => ({
      ...prev,
      [sid]: {
        ...(prev[sid] || { shipping_method: 'store_courier', payment_method: 'bank_transfer' }),
        [key]: value,
      },
    }));
  };

  const summary = stores.reduce(
    (acc, g) => {
      const opt = storeOptions[String(g.store_id)] || {
        shipping_method: 'store_courier',
        payment_method: 'bank_transfer',
      };
      const shipCost = g.shipping_options?.[opt.shipping_method] ?? 0;
      acc.subtotal += Number(g.subtotal);
      acc.shipping += Number(shipCost);
      acc.weight += Number(g.total_weight_kg);
      return acc;
    },
    { subtotal: 0, shipping: 0, weight: 0 }
  );
  const grandTotal = summary.subtotal + summary.shipping;

  const handleCheckout = async (e) => {
    e.preventDefault();
    setError('');
    if (!shippingAddress.trim()) {
      setError('Alamat pengiriman wajib diisi.');
      return;
    }
    setSubmitting(true);
    try {
      const { data } = await api.post('/orders/checkout', {
        shipping_address: shippingAddress.trim(),
        store_options: storeOptions,
      });
      await refreshCartCount('buyer');
      navigate('/buyer/orders', {
        state: {
          checkoutSuccess:
            data.message || 'Checkout berhasil! Silakan lakukan pembayaran pada pesanan Anda.',
        },
      });
    } catch (err) {
      setError(err.response?.data?.message || 'Checkout gagal. Silakan periksa kembali keranjang.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12">
        <div className="h-72 animate-pulse rounded-3xl border border-slate-200/70 bg-white" />
      </div>
    );
  }

  if (stores.length === 0) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <div className="rounded-3xl border border-slate-200/70 bg-white p-10 shadow-sm">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-agri-50 text-agri-600">
            <ShoppingCart className="h-8 w-8" />
          </div>
          <h1 className="mt-5 font-display text-xl font-extrabold text-slate-900">
            Keranjang Belanja Kosong
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Jelajahi berbagai pakan unggas, ruminansia, ikan, dan suplemen dari toko di Makale &amp;
            Rantepao.
          </p>
          <Link
            to="/katalog"
            className="group mt-7 inline-flex items-center gap-2.5 rounded-full bg-agri-600 py-2 pl-6 pr-2 font-display text-sm font-bold text-white shadow-sm transition hover:bg-agri-700"
          >
            <span>Mulai Belanja Pakan</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/20 text-white transition group-hover:translate-x-0.5">
              <ArrowRight className="h-4 w-4" />
            </span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="mb-8">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-agri-700">
          <Sprout className="h-3.5 w-3.5 text-agri-600" />
          Checkout Multi-Seller
        </span>
        <h1 className="mt-1.5 font-display text-2xl font-extrabold text-slate-900 sm:text-3xl">
          Keranjang Belanja
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Item dikelompokkan otomatis per toko. Checkout akan membuat{' '}
          <strong className="text-slate-800">{stores.length} pesanan terpisah</strong> sesuai
          masing-masing toko.
        </p>
      </div>

      {error && (
        <div className="mb-6 flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleCheckout} className="grid gap-7 lg:grid-cols-12">
        {/* Left: Grouped Stores */}
        <div className="space-y-6 lg:col-span-8">
          {stores.map((group) => {
            const opt = storeOptions[String(group.store_id)] || {
              shipping_method: 'store_courier',
              payment_method: 'bank_transfer',
            };
            const activeShippingCost = group.shipping_options?.[opt.shipping_method] ?? 0;

            return (
              <div
                key={group.store_id}
                className="overflow-hidden rounded-3xl border border-slate-200/70 bg-white shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-[#F7F9F6] px-6 py-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <Store className="h-4 w-4 text-agri-700" />
                    <Link
                      to={`/stores/${group.store_id}`}
                      className="font-display text-sm font-bold text-agri-900 hover:underline"
                    >
                      {group.store_name}
                    </Link>
                    {group.is_verified && (
                      <span className="inline-flex items-center gap-0.5 rounded-full bg-agri-100 px-2.5 py-0.5 text-[10px] font-semibold text-agri-800">
                        <BadgeCheck className="h-3 w-3 text-agri-600" />
                        Terverifikasi
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                      <MapPin className="h-3.5 w-3.5 text-earth-500" />
                      {group.city}
                    </span>
                  </div>

                  <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-700">
                    <Scale className="h-3.5 w-3.5 text-earth-600" />
                    Total Berat: {Number(group.total_weight_kg).toFixed(2)} kg
                  </span>
                </div>

                {group.store_status !== 'active' && (
                  <div className="bg-rose-50 px-6 py-2.5 text-xs font-semibold text-rose-700">
                    Toko ini sedang disuspend. Hapus produknya untuk melanjutkan checkout toko lain.
                  </div>
                )}

                <div className="divide-y divide-slate-100 px-6">
                  {group.items.map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-col gap-4 py-5 sm:flex-row sm:items-center"
                    >
                      <Link
                        to={`/products/${item.product_id}`}
                        className="h-20 w-24 shrink-0 overflow-hidden rounded-2xl border border-slate-200/70 bg-[#F3F6F1]"
                      >
                        {item.image_url ? (
                          <img
                            src={assetUrl(item.image_url)}
                            alt={item.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-agri-300">
                            <Package className="h-7 w-7" />
                          </div>
                        )}
                      </Link>

                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-earth-600">
                          {item.brand}
                        </p>
                        <Link
                          to={`/products/${item.product_id}`}
                          className="line-clamp-1 font-display text-sm font-bold text-slate-900 hover:text-agri-700"
                        >
                          {item.name}
                        </Link>
                        <div className="mt-1 flex flex-wrap items-center gap-2.5 text-xs text-slate-500">
                          <span>{formatRupiah(item.price)} / pcs</span>
                          <span>•</span>
                          <span>
                            {Number(item.weight_kg)} kg × {item.quantity} ={' '}
                            <strong className="text-slate-700">
                              {Number(item.item_weight_kg).toFixed(2)} kg
                            </strong>
                          </span>
                          <span>•</span>
                          <span>Stok: {item.stock}</span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-4 sm:justify-end">
                        <div className="flex items-center rounded-full border border-slate-200 bg-[#F7F9F6]">
                          <button
                            type="button"
                            onClick={() => handleQtyChange(item.id, item.quantity - 1)}
                            disabled={item.quantity <= 1}
                            className="px-3 py-1.5 text-sm font-bold text-slate-700 disabled:opacity-40"
                          >
                            −
                          </button>
                          <span className="w-8 text-center font-display text-xs font-bold text-slate-900">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleQtyChange(item.id, item.quantity + 1)}
                            disabled={item.quantity >= item.stock}
                            className="px-3 py-1.5 text-sm font-bold text-slate-700 disabled:opacity-40"
                          >
                            +
                          </button>
                        </div>

                        <div className="min-w-[105px] text-right">
                          <p className="font-display text-sm font-extrabold text-agri-800">
                            {formatRupiah(item.item_subtotal)}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleRemove(item.id)}
                          className="rounded-full p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                          title="Hapus"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Per-store Shipping & Payment */}
                <div className="grid gap-5 border-t border-slate-100 bg-[#F7F9F6]/80 p-6 md:grid-cols-2">
                  <div>
                    <label className="mb-2.5 flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-wider text-slate-600">
                      <Truck className="h-4 w-4 text-agri-600" />
                      Pilih Pengiriman Toko
                    </label>
                    <div className="space-y-2">
                      {[
                        {
                          key: 'pickup',
                          title: 'Ambil di Toko',
                          desc: 'Rp 0 (ambil langsung di gudang seller)',
                          cost: group.shipping_options.pickup,
                        },
                        {
                          key: 'store_courier',
                          title: 'Kurir Toko',
                          desc: `Rp 1.500/kg × ${group.total_weight_kg} kg`,
                          cost: group.shipping_options.store_courier,
                        },
                        {
                          key: 'cargo',
                          title: 'Kargo Lokal',
                          desc: `Rp 2.500/kg × ${group.total_weight_kg} kg`,
                          cost: group.shipping_options.cargo,
                        },
                      ].map((s) => (
                        <label
                          key={s.key}
                          className={`flex cursor-pointer items-center justify-between rounded-2xl border p-3 text-xs transition ${
                            opt.shipping_method === s.key
                              ? 'border-agri-600 bg-agri-50/70 text-agri-900'
                              : 'border-slate-200/80 bg-white hover:border-slate-300'
                          }`}
                        >
                          <div className="flex items-center gap-2.5">
                            <input
                              type="radio"
                              name={`ship-${group.store_id}`}
                              checked={opt.shipping_method === s.key}
                              onChange={() => setOption(group.store_id, 'shipping_method', s.key)}
                              className="accent-agri-600"
                            />
                            <div>
                              <p className="font-display font-bold">{s.title}</p>
                              <p className="text-[11px] text-slate-500">{s.desc}</p>
                            </div>
                          </div>
                          <span className="font-display font-bold text-agri-800">
                            {formatRupiah(s.cost)}
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="mb-2.5 flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-wider text-slate-600">
                      <CreditCard className="h-4 w-4 text-earth-600" />
                      Metode Pembayaran Toko
                    </label>
                    <div className="space-y-2">
                      <label
                        className={`flex cursor-pointer items-start gap-2.5 rounded-2xl border p-3 text-xs transition ${
                          !group.has_bank_transfer
                            ? 'cursor-not-allowed border-slate-200 bg-slate-100 opacity-50'
                            : opt.payment_method === 'bank_transfer'
                              ? 'border-agri-600 bg-agri-50/70 text-agri-900'
                              : 'border-slate-200/80 bg-white hover:border-slate-300'
                        }`}
                      >
                        <input
                          type="radio"
                          name={`pay-${group.store_id}`}
                          disabled={!group.has_bank_transfer}
                          checked={opt.payment_method === 'bank_transfer'}
                          onChange={() =>
                            setOption(group.store_id, 'payment_method', 'bank_transfer')
                          }
                          className="mt-0.5 accent-agri-600"
                        />
                        <div className="flex-1">
                          <p className="flex items-center gap-1.5 font-display font-bold">
                            <CreditCard className="h-3.5 w-3.5 text-agri-600" />
                            Transfer Bank Statis
                          </p>
                          <p className="mt-0.5 text-[11px] text-slate-500">
                            {group.has_bank_transfer
                              ? `Bank ${group.bank_name} • a.n. ${group.bank_account_holder || group.store_name}`
                              : 'Toko belum mengatur nomor rekening bank'}
                          </p>
                        </div>
                      </label>

                      <label
                        className={`flex cursor-pointer items-start gap-2.5 rounded-2xl border p-3 text-xs transition ${
                          !group.has_qris
                            ? 'cursor-not-allowed border-slate-200 bg-slate-100 opacity-50'
                            : opt.payment_method === 'qris'
                              ? 'border-agri-600 bg-agri-50/70 text-agri-900'
                              : 'border-slate-200/80 bg-white hover:border-slate-300'
                        }`}
                      >
                        <input
                          type="radio"
                          name={`pay-${group.store_id}`}
                          disabled={!group.has_qris}
                          checked={opt.payment_method === 'qris'}
                          onChange={() => setOption(group.store_id, 'payment_method', 'qris')}
                          className="mt-0.5 accent-agri-600"
                        />
                        <div className="flex-1">
                          <p className="flex items-center gap-1.5 font-display font-bold">
                            <QrCode className="h-3.5 w-3.5 text-earth-600" />
                            QRIS Statis Toko
                          </p>
                          <p className="mt-0.5 text-[11px] text-slate-500">
                            {group.has_qris
                              ? 'Scan QRIS milik toko lalu unggah bukti bayar'
                              : 'Toko belum mengunggah gambar QRIS'}
                          </p>
                        </div>
                      </label>
                    </div>

                    <div className="mt-3 flex items-center justify-between rounded-2xl border border-slate-200/80 bg-white px-4 py-3 text-xs">
                      <span className="font-semibold text-slate-600">Total Tagihan Toko Ini</span>
                      <span className="font-display text-sm font-extrabold text-agri-800">
                        {formatRupiah(group.subtotal + activeShippingCost)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Right: Summary */}
        <div className="lg:col-span-4">
          <div className="sticky top-28 rounded-3xl border border-slate-200/70 bg-white p-6 shadow-sm sm:p-7">
            <h2 className="font-display text-base font-extrabold text-slate-900">
              Ringkasan Checkout
            </h2>

            <div className="mt-4">
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Alamat Pengiriman Lengkap *
              </label>
              <textarea
                required
                rows={3}
                value={shippingAddress}
                onChange={(e) => setShippingAddress(e.target.value)}
                placeholder="Jl. Nusantara No. 18, Makale / Rantepao..."
                className="w-full rounded-2xl border border-slate-200 bg-[#F7F9F6] px-3.5 py-2.5 text-sm focus:border-agri-500 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="mt-5 space-y-2.5 border-t border-slate-100 pt-4 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Jumlah Toko / Order</span>
                <span className="font-semibold text-slate-900">{stores.length} Pesanan</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Total Berat Pakan</span>
                <span className="font-semibold text-slate-900">{summary.weight.toFixed(2)} kg</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Subtotal Produk</span>
                <span className="font-semibold text-slate-900">{formatRupiah(summary.subtotal)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Total Ongkos Kirim</span>
                <span className="font-semibold text-slate-900">{formatRupiah(summary.shipping)}</span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-3 font-display text-base font-extrabold text-agri-900">
                <span>Grand Total</span>
                <span>{formatRupiah(grandTotal)}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="group mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-agri-600 py-3.5 font-display text-sm font-bold text-white shadow-sm transition hover:bg-agri-700 disabled:opacity-50"
            >
              <span>
                {submitting ? 'Memproses Pesanan...' : `Buat ${stores.length} Pesanan Sekarang`}
              </span>
              <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
            </button>

            <p className="mt-3 text-center text-[11px] leading-relaxed text-slate-500">
              Stok dikurangi secara atomik. Setelah checkout, instruksi rekening &amp; QRIS tiap
              toko langsung muncul di halaman Pesanan Saya.
            </p>
          </div>
        </div>
      </form>
    </div>
  );
}
