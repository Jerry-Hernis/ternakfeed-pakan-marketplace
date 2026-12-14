import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  BadgeCheck,
  MapPin,
  Scale,
  Calendar,
  Sparkles,
  ShoppingCart,
  MessageCircle,
  Star,
  Store,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  CreditCard,
  QrCode,
  Package,
  ChevronRight,
} from 'lucide-react';
import api, { assetUrl, buildWhatsAppUrl, formatDate, formatRupiah } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, refreshCartCount } = useAuth();

  const [product, setProduct] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  useEffect(() => {
    const fetchDetail = async () => {
      setLoading(true);
      setError('');
      try {
        const { data } = await api.get(`/products/${id}`);
        setProduct(data.product);
        setReviews(data.reviews || []);
      } catch (err) {
        setError(err.response?.data?.message || 'Gagal memuat detail produk.');
      } finally {
        setLoading(false);
      }
    };
    fetchDetail();
  }, [id]);

  const handleAddToCart = async () => {
    setFeedback({ type: '', text: '' });
    if (!user) {
      navigate('/login');
      return;
    }
    if (user.role !== 'buyer') {
      setFeedback({
        type: 'error',
        text: 'Hanya akun Buyer (Pembeli) yang dapat menambahkan produk ke keranjang.',
      });
      return;
    }
    setAdding(true);
    try {
      const { data } = await api.post('/cart', {
        product_id: product.id,
        quantity,
      });
      await refreshCartCount('buyer');
      setFeedback({ type: 'success', text: data.message });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Gagal menambahkan ke keranjang.',
      });
    } finally {
      setAdding(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12">
        <div className="h-96 animate-pulse rounded-3xl border border-slate-200/70 bg-white" />
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="rounded-3xl border border-rose-200 bg-white p-9">
          <AlertCircle className="mx-auto h-10 w-10 text-rose-500" />
          <h2 className="mt-3 font-display text-lg font-bold text-slate-900">
            {error || 'Produk tidak ditemukan'}
          </h2>
          <Link
            to="/katalog"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-agri-600 px-6 py-2.5 font-display text-sm font-semibold text-white hover:bg-agri-700"
          >
            <ArrowLeft className="h-4 w-4" />
            Kembali ke Katalog
          </Link>
        </div>
      </div>
    );
  }

  const waUrl = buildWhatsAppUrl(
    product.whatsapp_number,
    `Halo ${product.store_name}, saya tertarik dengan produk "${product.name}" di TernakFeed. Apakah stok masih tersedia?`
  );
  const pricePerKg =
    Number(product.weight_kg) > 0 ? Number(product.price) / Number(product.weight_kg) : 0;
  const maxQty = Math.max(1, Number(product.stock));

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      {/* Breadcrumb */}
      <nav className="mb-6 flex flex-wrap items-center gap-1.5 text-xs font-medium text-slate-500">
        <Link to="/" className="hover:text-agri-700">
          Home
        </Link>
        <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
        <Link to="/katalog" className="hover:text-agri-700">
          Katalog Produk
        </Link>
        <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
        <span className="truncate font-semibold text-agri-800">{product.name}</span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left: Image & Store Card */}
        <div className="lg:col-span-5">
          <div className="overflow-hidden rounded-3xl border border-slate-200/70 bg-white shadow-sm">
            {product.image_url ? (
              <img
                src={assetUrl(product.image_url)}
                alt={product.name}
                className="aspect-[4/3] w-full object-cover"
              />
            ) : (
              <div className="flex aspect-[4/3] items-center justify-center bg-[#F3F6F1] text-agri-300">
                <Package className="h-16 w-16" />
              </div>
            )}
          </div>

          <div className="mt-5 rounded-3xl border border-slate-200/70 bg-white p-6 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div>
                <Link
                  to={`/stores/${product.store_id}`}
                  className="inline-flex items-center gap-1.5 font-display text-base font-extrabold text-slate-900 hover:text-agri-700"
                >
                  <Store className="h-4 w-4 text-agri-600" />
                  {product.store_name}
                </Link>
                <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-earth-500" />
                    {product.city}
                  </span>
                  {Boolean(product.is_verified) && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-agri-50 px-2.5 py-0.5 text-[11px] font-semibold text-agri-700">
                      <BadgeCheck className="h-3.5 w-3.5 text-agri-600" />
                      Toko Terverifikasi
                    </span>
                  )}
                </div>
              </div>
              <Link
                to={`/stores/${product.store_id}`}
                className="rounded-full border border-slate-200 bg-[#F7F9F6] px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-agri-300 hover:text-agri-800"
              >
                Lihat Toko
              </Link>
            </div>

            <div className="mt-4 flex flex-wrap gap-2 text-[11px] font-medium text-slate-600">
              {product.bank_name && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F7F9F6] px-3 py-1">
                  <CreditCard className="h-3.5 w-3.5 text-agri-600" />
                  Transfer Bank ({product.bank_name})
                </span>
              )}
              {product.qris_image_url && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F7F9F6] px-3 py-1">
                  <QrCode className="h-3.5 w-3.5 text-earth-600" />
                  QRIS Statis Tersedia
                </span>
              )}
            </div>

            {waUrl && (
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-agri-600 px-5 py-2.5 font-display text-sm font-bold text-white shadow-sm transition hover:bg-agri-700"
              >
                <MessageCircle className="h-4 w-4" />
                Chat Seller via WhatsApp
              </a>
            )}
          </div>
        </div>

        {/* Right: Specifications & Reviews */}
        <div className="lg:col-span-7">
          <div className="rounded-3xl border border-slate-200/70 bg-white p-6 shadow-sm sm:p-8">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="rounded-full bg-agri-50 px-3.5 py-1 font-display text-xs font-semibold text-agri-800">
                {product.category_name}
              </span>
              <span className="text-xs font-semibold uppercase tracking-wider text-earth-600">
                Merek: {product.brand}
              </span>
            </div>

            <h1 className="mt-3 font-display text-2xl font-extrabold text-slate-900 sm:text-3xl">
              {product.name}
            </h1>

            <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
              <span className="inline-flex items-center gap-1 font-semibold text-slate-800">
                <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                {Number(product.avg_rating) > 0
                  ? Number(product.avg_rating).toFixed(1)
                  : 'Belum ada rating'}
              </span>
              <span className="text-slate-300">|</span>
              <span className="text-slate-500">{product.review_count} Ulasan</span>
              <span className="text-slate-300">|</span>
              <span
                className={`font-semibold ${
                  Number(product.stock) > 0 ? 'text-agri-700' : 'text-rose-600'
                }`}
              >
                {Number(product.stock) > 0 ? `Stok Tersedia: ${product.stock}` : 'Stok Habis'}
              </span>
            </div>

            <div className="mt-6 rounded-2xl border border-agri-100 bg-[#F7F9F6] p-5">
              <p className="font-display text-3xl font-extrabold text-agri-800">
                {formatRupiah(product.price)}
              </p>
              <p className="mt-1 text-xs font-medium text-slate-600">
                Estimasi {formatRupiah(pricePerKg)} / kg • Kemasan {Number(product.weight_kg)} kg
              </p>
            </div>

            {/* Feed Specs */}
            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border border-slate-200/70 bg-white p-4">
                <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                  <Scale className="h-4 w-4 text-agri-600" />
                  Berat Kemasan
                </div>
                <p className="mt-1.5 font-display text-base font-bold text-slate-900">
                  {Number(product.weight_kg)} kg
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200/70 bg-white p-4">
                <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                  <Calendar className="h-4 w-4 text-earth-600" />
                  Kedaluwarsa
                </div>
                <p className="mt-1.5 font-display text-base font-bold text-slate-900">
                  {formatDate(product.expired_date)}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200/70 bg-white p-4">
                <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                  <Package className="h-4 w-4 text-agri-600" />
                  Stok Gudang
                </div>
                <p className="mt-1.5 font-display text-base font-bold text-slate-900">
                  {product.stock} karung/pcs
                </p>
              </div>
            </div>

            {product.nutrition_info && (
              <div className="mt-4 rounded-2xl border border-earth-200/70 bg-earth-50/60 p-4">
                <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-earth-700">
                  <Sparkles className="h-4 w-4" />
                  Kandungan Nutrisi
                </div>
                <p className="mt-1.5 text-sm font-semibold text-slate-800">
                  {product.nutrition_info}
                </p>
              </div>
            )}

            <div className="mt-6">
              <h2 className="font-display text-sm font-bold text-slate-900">Deskripsi Produk</h2>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-600">
                {product.description || 'Tidak ada deskripsi tambahan.'}
              </p>
            </div>

            {/* Add to Cart */}
            <div className="mt-7 border-t border-slate-100 pt-6">
              {feedback.text && (
                <div
                  className={`mb-4 flex items-center justify-between gap-2 rounded-2xl border px-4 py-3 text-sm font-medium ${
                    feedback.type === 'success'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                      : 'border-rose-200 bg-rose-50 text-rose-700'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    {feedback.type === 'success' ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                    ) : (
                      <AlertCircle className="h-4 w-4 shrink-0" />
                    )}
                    {feedback.text}
                  </span>
                  {feedback.type === 'success' && (
                    <Link
                      to="/cart"
                      className="shrink-0 rounded-full bg-agri-700 px-3.5 py-1 text-xs font-bold text-white hover:bg-agri-800"
                    >
                      Buka Keranjang
                    </Link>
                  )}
                </div>
              )}

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="flex items-center rounded-full border border-slate-200 bg-[#F7F9F6] px-1">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="h-10 w-10 text-base font-bold text-slate-700 hover:text-agri-700"
                  >
                    −
                  </button>
                  <input
                    type="number"
                    min={1}
                    max={maxQty}
                    value={quantity}
                    onChange={(e) => {
                      const val = parseInt(e.target.value, 10) || 1;
                      setQuantity(Math.min(maxQty, Math.max(1, val)));
                    }}
                    className="w-14 bg-transparent text-center font-display text-sm font-bold text-slate-900 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                    className="h-10 w-10 text-base font-bold text-slate-700 hover:text-agri-700"
                  >
                    +
                  </button>
                </div>

                <button
                  type="button"
                  disabled={adding || Number(product.stock) <= 0}
                  onClick={handleAddToCart}
                  className="flex flex-1 items-center justify-center gap-2 rounded-full bg-agri-600 px-6 py-3 font-display text-sm font-bold text-white shadow-sm transition hover:bg-agri-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <ShoppingCart className="h-4 w-4" />
                  {adding
                    ? 'Menambahkan...'
                    : Number(product.stock) <= 0
                      ? 'Stok Habis'
                      : `Tambah ke Keranjang • ${formatRupiah(Number(product.price) * quantity)}`}
                </button>
              </div>
              <p className="mt-2.5 text-xs text-slate-500">
                Total berat pilihan:{' '}
                <strong className="text-slate-700">
                  {(Number(product.weight_kg) * quantity).toFixed(2)} kg
                </strong>{' '}
                (ongkir dihitung otomatis per toko di halaman keranjang).
              </p>
            </div>
          </div>

          {/* Reviews */}
          <div className="mt-6 rounded-3xl border border-slate-200/70 bg-white p-6 shadow-sm sm:p-8">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-extrabold text-slate-900">
                Ulasan Peternak ({reviews.length})
              </h2>
              {Number(product.avg_rating) > 0 && (
                <div className="flex items-center gap-1.5 rounded-full bg-amber-50 px-3.5 py-1 text-xs font-bold text-amber-800">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  {Number(product.avg_rating).toFixed(1)} / 5.0
                </div>
              )}
            </div>

            {reviews.length === 0 ? (
              <p className="mt-5 rounded-2xl bg-[#F7F9F6] p-6 text-center text-sm text-slate-500">
                Belum ada ulasan untuk produk ini. Berikan ulasan setelah pesanan selesai!
              </p>
            ) : (
              <div className="mt-5 divide-y divide-slate-100">
                {reviews.map((rev) => (
                  <div key={rev.id} className="py-4 first:pt-2 last:pb-0">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-agri-100 font-display text-xs font-bold text-agri-800">
                          {rev.buyer_name?.charAt(0)?.toUpperCase()}
                        </div>
                        <div>
                          <p className="font-display text-sm font-bold text-slate-900">
                            {rev.buyer_name}
                          </p>
                          <p className="text-[11px] text-slate-400">{formatDate(rev.created_at)}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <Star
                            key={n}
                            className={`h-4 w-4 ${
                              n <= Number(rev.rating)
                                ? 'fill-amber-400 text-amber-400'
                                : 'text-slate-200'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                    {rev.comment && (
                      <p className="mt-3 text-sm leading-relaxed text-slate-600">{rev.comment}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
