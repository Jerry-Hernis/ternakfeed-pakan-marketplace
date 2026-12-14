import { useEffect, useState, useCallback } from 'react';
import { useLocation, Link } from 'react-router-dom';
import {
  Package,
  Store,
  BadgeCheck,
  CreditCard,
  QrCode,
  Upload,
  CheckCircle2,
  AlertCircle,
  MessageCircle,
  Star,
  Copy,
  Check,
  Truck,
  ExternalLink,
  Sprout,
} from 'lucide-react';
import api, {
  assetUrl,
  buildWhatsAppUrl,
  formatDate,
  formatRupiah,
  ORDER_STATUS_META,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_META,
  SHIPPING_LABELS,
} from '../api/client';

export default function BuyerOrdersPage() {
  const location = useLocation();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterTab, setFilterTab] = useState('all');
  const [banner, setBanner] = useState(location.state?.checkoutSuccess || '');
  const [error, setError] = useState('');

  const [proofFiles, setProofFiles] = useState({});
  const [uploadingId, setUploadingId] = useState(null);
  const [copiedId, setCopiedId] = useState(null);

  const [openReviewKey, setOpenReviewKey] = useState(null);
  const [reviewForm, setReviewForm] = useState({ rating: 5, comment: '' });
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/orders/buyer');
      setOrders(data.orders || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Gagal memuat daftar pesanan.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const handleCopyAccount = (orderId, accountNumber) => {
    navigator.clipboard?.writeText(accountNumber);
    setCopiedId(orderId);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const handleUploadProof = async (orderId) => {
    const file = proofFiles[orderId];
    if (!file) {
      setError('Pilih file gambar bukti pembayaran terlebih dahulu (JPG/PNG/WEBP, maks 2 MB).');
      return;
    }
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Format file harus JPG, PNG, atau WEBP.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError('Ukuran file bukti pembayaran maksimal 2 MB.');
      return;
    }

    setUploadingId(orderId);
    setError('');
    setBanner('');
    try {
      const fd = new FormData();
      fd.append('payment_proof', file);
      const { data } = await api.post(`/orders/${orderId}/payment-proof`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setBanner(data.message);
      setProofFiles((prev) => ({ ...prev, [orderId]: null }));
      await loadOrders();
    } catch (err) {
      setError(err.response?.data?.message || 'Gagal mengunggah bukti pembayaran.');
    } finally {
      setUploadingId(null);
    }
  };

  const handleConfirmCompleted = async (orderId) => {
    setError('');
    setBanner('');
    try {
      const { data } = await api.patch(`/orders/${orderId}/status`, { status: 'completed' });
      setBanner(data.message || 'Pesanan dikonfirmasi selesai!');
      await loadOrders();
    } catch (err) {
      setError(err.response?.data?.message || 'Gagal mengonfirmasi pesanan selesai.');
    }
  };

  const handleSubmitReview = async (orderId, productId) => {
    setSubmittingReview(true);
    setError('');
    setBanner('');
    try {
      const { data } = await api.post('/reviews', {
        order_id: orderId,
        product_id: productId,
        rating: reviewForm.rating,
        comment: reviewForm.comment,
      });
      setBanner(data.message);
      setOpenReviewKey(null);
      setReviewForm({ rating: 5, comment: '' });
      await loadOrders();
    } catch (err) {
      setError(err.response?.data?.message || 'Gagal mengirim ulasan.');
    } finally {
      setSubmittingReview(false);
    }
  };

  const filteredOrders = orders.filter((o) => {
    if (filterTab === 'unpaid')
      return ['unpaid', 'rejected'].includes(o.payment_status) && o.status !== 'cancelled';
    if (filterTab === 'verifying') return o.payment_status === 'waiting_verification';
    if (filterTab === 'ongoing')
      return o.payment_status === 'paid' && !['completed', 'cancelled'].includes(o.status);
    if (filterTab === 'completed') return o.status === 'completed';
    return true;
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-agri-700">
            <Sprout className="h-3.5 w-3.5 text-agri-600" />
            Dashboard Buyer
          </span>
          <h1 className="mt-1.5 font-display text-2xl font-extrabold text-slate-900 sm:text-3xl">
            Pesanan Saya
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Pantau status pembayaran per toko, unggah bukti bayar, dan beri ulasan setelah selesai.
          </p>
        </div>
        <Link
          to="/katalog"
          className="inline-flex items-center justify-center rounded-full bg-agri-600 px-5 py-2.5 font-display text-sm font-bold text-white shadow-sm transition hover:bg-agri-700"
        >
          Belanja Pakan Lagi
        </Link>
      </div>

      {banner && (
        <div className="mb-5 flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{banner}</span>
        </div>
      )}

      {error && (
        <div className="mb-5 flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="mb-6 flex flex-wrap gap-2">
        {[
          { key: 'all', label: `Semua (${orders.length})` },
          {
            key: 'unpaid',
            label: `Perlu Bayar (${orders.filter((o) => ['unpaid', 'rejected'].includes(o.payment_status) && o.status !== 'cancelled').length})`,
          },
          {
            key: 'verifying',
            label: `Menunggu Verifikasi (${orders.filter((o) => o.payment_status === 'waiting_verification').length})`,
          },
          {
            key: 'ongoing',
            label: `Diproses / Dikirim (${orders.filter((o) => o.payment_status === 'paid' && !['completed', 'cancelled'].includes(o.status)).length})`,
          },
          {
            key: 'completed',
            label: `Selesai (${orders.filter((o) => o.status === 'completed').length})`,
          },
        ].map((t) => (
          <button
            type="button"
            key={t.key}
            onClick={() => setFilterTab(t.key)}
            className={`rounded-full px-4 py-2 font-display text-xs font-semibold transition ${
              filterTab === t.key
                ? 'bg-agri-700 text-white shadow-sm'
                : 'border border-slate-200/80 bg-white text-slate-600 hover:border-agri-300'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((n) => (
            <div
              key={n}
              className="h-52 animate-pulse rounded-3xl border border-slate-200/70 bg-white"
            />
          ))}
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white py-16 text-center">
          <Package className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-3 text-sm font-medium text-slate-600">
            Belum ada pesanan pada kategori ini.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {filteredOrders.map((order) => {
            const payBadge = PAYMENT_STATUS_META[order.payment_status] || PAYMENT_STATUS_META.unpaid;
            const ordBadge = ORDER_STATUS_META[order.status] || ORDER_STATUS_META.pending;
            const needsPayment =
              ['unpaid', 'rejected'].includes(order.payment_status) && order.status !== 'cancelled';
            const canBuyerComplete =
              order.status === 'shipped' ||
              (order.status === 'processed' && order.shipping_method === 'pickup');
            const waUrl = buildWhatsAppUrl(
              order.store_whatsapp,
              `Halo ${order.store_name}, saya ingin menanyakan pesanan ${order.order_code} di TernakFeed.`
            );

            return (
              <div
                key={order.id}
                className="overflow-hidden rounded-3xl border border-slate-200/70 bg-white shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-[#F7F9F6] px-6 py-4">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono text-xs font-bold text-agri-900">
                      {order.order_code}
                    </span>
                    <span className="text-slate-300">•</span>
                    <Link
                      to={`/stores/${order.store_id}`}
                      className="inline-flex items-center gap-1 font-display text-xs font-bold text-slate-800 hover:text-agri-700"
                    >
                      <Store className="h-3.5 w-3.5 text-agri-600" />
                      {order.store_name}
                      {Boolean(order.store_verified) && (
                        <BadgeCheck className="h-3.5 w-3.5 text-agri-600" />
                      )}
                    </Link>
                    <span className="text-xs text-slate-400">{formatDate(order.created_at)}</span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full border px-3 py-0.5 text-[11px] font-semibold ${payBadge.cls}`}
                    >
                      Bayar: {payBadge.label}
                    </span>
                    <span
                      className={`rounded-full border px-3 py-0.5 text-[11px] font-semibold ${ordBadge.cls}`}
                    >
                      Order: {ordBadge.label}
                    </span>
                  </div>
                </div>

                <div className="divide-y divide-slate-100 px-6">
                  {order.items.map((item) => {
                    const reviewKey = `${order.id}:${item.product_id}`;
                    const isReviewOpen = openReviewKey === reviewKey;

                    return (
                      <div key={item.id} className="py-4">
                        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                          <div className="flex items-center gap-3.5">
                            <div className="h-14 w-16 shrink-0 overflow-hidden rounded-xl border border-slate-200/70 bg-[#F3F6F1]">
                              {item.image_url ? (
                                <img
                                  src={assetUrl(item.image_url)}
                                  alt={item.product_name || 'Produk'}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <div className="flex h-full w-full items-center justify-center text-agri-300">
                                  <Package className="h-5 w-5" />
                                </div>
                              )}
                            </div>
                            <div>
                              <p className="font-display text-sm font-bold text-slate-900">
                                {item.product_name || 'Produk telah dihapus'}
                              </p>
                              <p className="text-xs text-slate-500">
                                {item.quantity} × {formatRupiah(item.price_at_purchase)}
                                {item.weight_kg ? ` • ${item.weight_kg} kg/pcs` : ''}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-3 sm:justify-end">
                            <p className="font-display text-sm font-extrabold text-slate-900">
                              {formatRupiah(Number(item.price_at_purchase) * Number(item.quantity))}
                            </p>

                            {order.status === 'completed' &&
                              item.product_id &&
                              (item.reviewed ? (
                                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-emerald-700">
                                  <CheckCircle2 className="h-3 w-3" />
                                  Sudah Diulas
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenReviewKey(isReviewOpen ? null : reviewKey);
                                    setReviewForm({ rating: 5, comment: '' });
                                  }}
                                  className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-3.5 py-1.5 text-xs font-semibold text-amber-800 transition hover:bg-amber-100"
                                >
                                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                                  Beri Ulasan
                                </button>
                              ))}
                          </div>
                        </div>

                        {isReviewOpen && (
                          <div className="mt-3 rounded-2xl border border-amber-200 bg-amber-50/50 p-4">
                            <p className="font-display text-xs font-bold text-slate-800">
                              Beri Rating &amp; Ulasan untuk {item.product_name}
                            </p>
                            <div className="mt-2 flex items-center gap-1.5">
                              {[1, 2, 3, 4, 5].map((star) => (
                                <button
                                  key={star}
                                  type="button"
                                  onClick={() =>
                                    setReviewForm((prev) => ({ ...prev, rating: star }))
                                  }
                                  className="p-0.5 transition hover:scale-110"
                                >
                                  <Star
                                    className={`h-6 w-6 ${
                                      star <= reviewForm.rating
                                        ? 'fill-amber-400 text-amber-500'
                                        : 'text-slate-300'
                                    }`}
                                  />
                                </button>
                              ))}
                              <span className="ml-2 text-xs font-semibold text-amber-800">
                                {reviewForm.rating} / 5 Bintang
                              </span>
                            </div>
                            <textarea
                              rows={2}
                              value={reviewForm.comment}
                              onChange={(e) =>
                                setReviewForm((prev) => ({ ...prev, comment: e.target.value }))
                              }
                              placeholder="Ceritakan kualitas pakan, kesegaran karung, dan pengiriman seller..."
                              className="mt-2.5 w-full rounded-xl border border-amber-200 bg-white px-3.5 py-2 text-xs focus:border-agri-500 focus:outline-none"
                            />
                            <div className="mt-3 flex justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => setOpenReviewKey(null)}
                                className="rounded-full border border-slate-200 bg-white px-4 py-1.5 text-xs font-semibold text-slate-600"
                              >
                                Batal
                              </button>
                              <button
                                type="button"
                                disabled={submittingReview}
                                onClick={() => handleSubmitReview(order.id, item.product_id)}
                                className="rounded-full bg-agri-600 px-5 py-1.5 font-display text-xs font-bold text-white hover:bg-agri-700 disabled:opacity-50"
                              >
                                {submittingReview ? 'Mengirim...' : 'Kirim Ulasan'}
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 bg-[#F7F9F6]/60 px-6 py-4 text-xs">
                  <div className="space-y-1 text-slate-600">
                    <p className="flex items-center gap-1.5">
                      <Truck className="h-3.5 w-3.5 text-agri-600" />
                      <span>
                        Pengiriman: <strong>{SHIPPING_LABELS[order.shipping_method]}</strong> •
                        Berat: <strong>{order.total_weight_kg} kg</strong> • Ongkir:{' '}
                        <strong>{formatRupiah(order.shipping_cost)}</strong>
                      </span>
                    </p>
                    <p>
                      Metode Bayar:{' '}
                      <strong>{PAYMENT_METHOD_LABELS[order.payment_method]}</strong> • Alamat:{' '}
                      {order.shipping_address}
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    {waUrl && (
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-full border border-agri-200 bg-agri-50 px-3.5 py-2 text-xs font-semibold text-agri-800 transition hover:bg-agri-100"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        Chat Seller
                      </a>
                    )}
                    <div className="text-right">
                      <span className="block text-[11px] text-slate-500">Total Bayar</span>
                      <span className="font-display text-base font-extrabold text-agri-800">
                        {formatRupiah(order.total_amount)}
                      </span>
                    </div>
                  </div>
                </div>

                {needsPayment && (
                  <div className="border-t border-amber-200/80 bg-amber-50/50 p-6">
                    {order.payment_status === 'rejected' && (
                      <div className="mb-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700">
                        Bukti pembayaran sebelumnya ditolak oleh Seller. Silakan periksa nominal
                        &amp; tujuan pembayaran lalu unggah ulang bukti baru.
                      </div>
                    )}

                    <div className="grid gap-5 md:grid-cols-2">
                      <div className="rounded-2xl border border-slate-200/80 bg-white p-5">
                        <p className="flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-wider text-agri-800">
                          {order.payment_method === 'qris' ? (
                            <>
                              <QrCode className="h-4 w-4 text-earth-600" />
                              Instruksi QRIS — {order.store_name}
                            </>
                          ) : (
                            <>
                              <CreditCard className="h-4 w-4 text-agri-600" />
                              Instruksi Transfer Bank — {order.store_name}
                            </>
                          )}
                        </p>

                        {order.payment_method === 'qris' ? (
                          <div className="mt-4 flex flex-col items-center">
                            {order.qris_image_url ? (
                              <a
                                href={assetUrl(order.qris_image_url)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-2.5"
                              >
                                <img
                                  src={assetUrl(order.qris_image_url)}
                                  alt={`QRIS ${order.store_name}`}
                                  className="h-44 w-44 object-contain"
                                />
                                <span className="mt-1.5 flex items-center justify-center gap-1 text-[11px] font-semibold text-agri-700">
                                  <ExternalLink className="h-3 w-3" /> Perbesar QRIS
                                </span>
                              </a>
                            ) : (
                              <p className="text-xs text-rose-600">
                                Gambar QRIS toko tidak tersedia.
                              </p>
                            )}
                            <p className="mt-2.5 text-center text-xs text-slate-600">
                              Scan QRIS sebesar{' '}
                              <strong className="text-agri-800">
                                {formatRupiah(order.total_amount)}
                              </strong>
                            </p>
                          </div>
                        ) : (
                          <div className="mt-4 space-y-2 text-xs">
                            <div className="flex justify-between rounded-xl bg-[#F7F9F6] px-3.5 py-2.5">
                              <span className="text-slate-500">Nama Bank</span>
                              <span className="font-bold text-slate-900">
                                {order.bank_name || '-'}
                              </span>
                            </div>
                            <div className="flex items-center justify-between rounded-xl bg-[#F7F9F6] px-3.5 py-2.5">
                              <span className="text-slate-500">No. Rekening</span>
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-sm font-bold text-agri-900">
                                  {order.bank_account_number || '-'}
                                </span>
                                {order.bank_account_number && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleCopyAccount(order.id, order.bank_account_number)
                                    }
                                    className="rounded-lg bg-agri-100 p-1 text-agri-700 hover:bg-agri-200"
                                    title="Salin Nomor Rekening"
                                  >
                                    {copiedId === order.id ? (
                                      <Check className="h-3.5 w-3.5" />
                                    ) : (
                                      <Copy className="h-3.5 w-3.5" />
                                    )}
                                  </button>
                                )}
                              </div>
                            </div>
                            <div className="flex justify-between rounded-xl bg-[#F7F9F6] px-3.5 py-2.5">
                              <span className="text-slate-500">Atas Nama</span>
                              <span className="font-semibold text-slate-900">
                                {order.bank_account_holder || order.store_name}
                              </span>
                            </div>
                            <div className="flex justify-between rounded-xl border border-agri-100 bg-agri-50 px-3.5 py-2.5">
                              <span className="font-semibold text-agri-800">Nominal Transfer</span>
                              <span className="font-display font-extrabold text-agri-900">
                                {formatRupiah(order.total_amount)}
                              </span>
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5">
                        <div>
                          <p className="flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-wider text-slate-800">
                            <Upload className="h-4 w-4 text-agri-600" />
                            Unggah Bukti Pembayaran
                          </p>
                          <p className="mt-1.5 text-xs text-slate-500">
                            Upload foto struk transfer atau pembayaran QRIS (JPG, PNG, WEBP • maks 2
                            MB).
                          </p>

                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            onChange={(e) =>
                              setProofFiles((prev) => ({
                                ...prev,
                                [order.id]: e.target.files?.[0] || null,
                              }))
                            }
                            className="mt-4 block w-full rounded-xl border border-slate-200 bg-[#F7F9F6] p-2 text-xs file:mr-3 file:rounded-full file:border-0 file:bg-agri-600 file:px-3.5 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-agri-700"
                          />
                        </div>

                        <button
                          type="button"
                          disabled={uploadingId === order.id}
                          onClick={() => handleUploadProof(order.id)}
                          className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-agri-600 py-2.5 font-display text-xs font-bold text-white transition hover:bg-agri-700 disabled:opacity-50"
                        >
                          <Upload className="h-4 w-4" />
                          {uploadingId === order.id ? 'Mengunggah...' : 'Kirim Bukti Pembayaran'}
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {!needsPayment && order.payment_proof_url && (
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-white px-6 py-3.5 text-xs">
                    <div className="flex items-center gap-2 text-slate-600">
                      <CheckCircle2 className="h-4 w-4 text-agri-600" />
                      <span>Bukti pembayaran telah diunggah.</span>
                      <a
                        href={assetUrl(order.payment_proof_url)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-agri-700 hover:underline"
                      >
                        Lihat Bukti <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>

                    {canBuyerComplete && (
                      <button
                        type="button"
                        onClick={() => handleConfirmCompleted(order.id)}
                        className="inline-flex items-center gap-1.5 rounded-full bg-agri-600 px-4 py-2 font-display text-xs font-bold text-white transition hover:bg-agri-700"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        Konfirmasi Pesanan Diterima / Selesai
                      </button>
                    )}
                  </div>
                )}

                {!order.payment_proof_url && canBuyerComplete && (
                  <div className="flex justify-end border-t border-slate-100 bg-white px-6 py-3.5">
                    <button
                      type="button"
                      onClick={() => handleConfirmCompleted(order.id)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-agri-600 px-4 py-2 font-display text-xs font-bold text-white transition hover:bg-agri-700"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Konfirmasi Pesanan Selesai
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
