import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  BadgeCheck,
  MapPin,
  MessageCircle,
  Star,
  Store,
  CreditCard,
  QrCode,
  ArrowLeft,
  AlertCircle,
  ChevronRight,
} from 'lucide-react';
import api, { buildWhatsAppUrl } from '../api/client';
import ProductCard from '../components/ProductCard';

export default function StoreProfilePage() {
  const { id } = useParams();
  const [store, setStore] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadStore = async () => {
      setLoading(true);
      setError('');
      try {
        const { data } = await api.get(`/stores/${id}`);
        setStore(data.store);
        setProducts(data.products || []);
      } catch (err) {
        setError(err.response?.data?.message || 'Gagal memuat profil toko.');
      } finally {
        setLoading(false);
      }
    };
    loadStore();
  }, [id]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12">
        <div className="h-56 animate-pulse rounded-3xl border border-slate-200/70 bg-white" />
      </div>
    );
  }

  if (error || !store) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="rounded-3xl border border-rose-200 bg-white p-9">
          <AlertCircle className="mx-auto h-10 w-10 text-rose-500" />
          <h2 className="mt-3 font-display text-lg font-bold text-slate-900">
            {error || 'Toko tidak ditemukan'}
          </h2>
          <Link
            to="/katalog"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-agri-600 px-6 py-2.5 font-display text-sm font-semibold text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Kembali ke Katalog
          </Link>
        </div>
      </div>
    );
  }

  const waUrl = buildWhatsAppUrl(
    store.whatsapp_number,
    `Halo ${store.store_name}, saya ingin bertanya mengenai produk pakan ternak di TernakFeed.`
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <nav className="mb-6 flex items-center gap-1.5 text-xs font-medium text-slate-500">
        <Link to="/" className="hover:text-agri-700">
          Home
        </Link>
        <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
        <Link to="/katalog" className="hover:text-agri-700">
          Katalog Produk
        </Link>
        <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
        <span className="font-semibold text-agri-800">{store.store_name}</span>
      </nav>

      {/* Store Header */}
      <div className="rounded-3xl bg-gradient-to-r from-agri-900 via-agri-800 to-agri-700 p-7 text-white shadow-sm sm:p-9">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div className="flex items-start gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-earth-300 backdrop-blur">
              <Store className="h-8 w-8" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="font-display text-2xl font-extrabold sm:text-3xl">
                  {store.store_name}
                </h1>
                {Boolean(store.is_verified) && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300/30 bg-emerald-400/20 px-3 py-0.5 text-xs font-semibold text-emerald-100">
                    <BadgeCheck className="h-3.5 w-3.5" />
                    Toko Terverifikasi
                  </span>
                )}
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-agri-100">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-earth-300" />
                  {store.city}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  {store.avg_rating
                    ? `${store.avg_rating} (${store.total_reviews} ulasan)`
                    : 'Belum ada ulasan'}
                </span>
                <span>{products.length} Produk Pakan</span>
              </div>
              {store.description && (
                <p className="mt-3 max-w-2xl text-sm leading-relaxed text-agri-100/90">
                  {store.description}
                </p>
              )}
              <div className="mt-4 flex flex-wrap gap-2 text-xs">
                {store.bank_name && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1">
                    <CreditCard className="h-3.5 w-3.5 text-earth-300" />
                    Transfer Bank ({store.bank_name})
                  </span>
                )}
                {store.qris_image_url && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1">
                    <QrCode className="h-3.5 w-3.5 text-emerald-300" />
                    QRIS Statis
                  </span>
                )}
              </div>
            </div>
          </div>

          {waUrl && (
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-earth-500 px-6 py-3 font-display text-sm font-bold text-white shadow-md transition hover:bg-earth-600"
            >
              <MessageCircle className="h-4 w-4" />
              Chat Seller via WhatsApp
            </a>
          )}
        </div>
      </div>

      {/* Store Products */}
      <div className="mt-10">
        <h2 className="mb-5 font-display text-xl font-extrabold text-slate-900">
          Etalase Produk ({products.length})
        </h2>
        {products.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-white py-14 text-center text-sm text-slate-500">
            Toko ini belum memiliki produk pakan.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {products.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
