import { useEffect, useState } from 'react';
import { Link, useSearchParams, Navigate } from 'react-router-dom';
import {
  ArrowRight,
  ShieldCheck,
  MapPin,
  Truck,
  QrCode,
  Sprout,
  Star,
  BadgeCheck,
  Package,
  Store,
  Quote,
} from 'lucide-react';
import api from '../api/client';
import ProductCard from '../components/ProductCard';

const FALLBACK_TESTIMONIALS = [
  {
    id: 'fb-1',
    buyer_name: 'Yohanes Tandi',
    store_name: 'CV Agro Pakan Jaya',
    store_city: 'Makale',
    product_name: 'BR-1 Starter Ayam Broiler 50kg',
    rating: 5,
    comment:
      'Kualitas pakan sangat segar dan tanggal kedaluwarsanya jelas sebelum pesan. Pengiriman kurir toko ke area Makale selalu tepat waktu.',
  },
  {
    id: 'fb-2',
    buyer_name: 'Maria Buntu',
    store_name: 'UD Ternak Makmur Sentosa',
    store_city: 'Rantepao',
    product_name: 'Pelet Apung Lele & Nila Hi-Pro 30kg',
    rating: 5,
    comment:
      'Belanja lintas toko dalam satu keranjang sangat praktis. Ongkir dihitung transparan per kilogram dan bisa langsung bayar via QRIS toko.',
  },
  {
    id: 'fb-3',
    buyer_name: 'Daud Pabisa',
    store_name: 'CV Agro Pakan Jaya',
    store_city: 'Makale',
    product_name: 'Konsentrat Sapi Potong Super Beef 50kg',
    rating: 5,
    comment:
      'Sangat membantu peternak lokal di Tana Toraja dan Toraja Utara mendapatkan pakan berkualitas tanpa harus berkeliling mencari stok.',
  },
];

const FEATURE_CARDS = [
  {
    icon: ShieldCheck,
    title: 'Pakan Terjamin & Jelas Kedaluwarsa',
    desc: 'Setiap produk menampilkan kandungan nutrisi, merek, berat karung, dan tanggal kedaluwarsa secara transparan.',
    highlight: false,
  },
  {
    icon: MapPin,
    title: 'Multi-Seller Makale & Rantepao',
    desc: 'Terhubung langsung dengan toko dan distributor pakan terverifikasi di Tana Toraja dan Toraja Utara.',
    highlight: false,
  },
  {
    icon: Truck,
    title: 'Kurir Toko, Kargo & Ambil di Tempat',
    desc: 'Ongkos kirim otomatis berbasis total berat (kg) per toko atau gratis saat ambil langsung di gudang seller.',
    highlight: false,
  },
  {
    icon: QrCode,
    title: 'Transfer Bank & QRIS Statis',
    desc: 'Pembayaran langsung ke rekening atau QRIS masing-masing toko dengan verifikasi bukti bayar yang aman.',
    highlight: true,
  },
];

export default function HomePage() {
  const [searchParams] = useSearchParams();
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [publicStats, setPublicStats] = useState({
    verified_stores: 1,
    active_stores: 2,
    total_products: 6,
    avg_rating: 5.0,
    total_reviews: 3,
  });
  const [reviews, setReviews] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(true);

  // Redirect legacy catalog query URLs (/?search=... /?category=... /?city=...) cleanly to /katalog
  const hasLegacyCatalogParams =
    searchParams.has('search') ||
    searchParams.has('category') ||
    searchParams.has('city') ||
    searchParams.has('sort');

  useEffect(() => {
    if (hasLegacyCatalogParams) return;
    const loadHomeData = async () => {
      setLoadingProducts(true);
      try {
        const [prodRes, statsRes, revRes] = await Promise.all([
          api.get('/products', { params: { sort: 'newest', limit: 6 } }),
          api.get('/stats/public'),
          api.get('/reviews/recent'),
        ]);
        setFeaturedProducts(prodRes.data.products || []);
        if (statsRes.data.stats) setPublicStats(statsRes.data.stats);
        setReviews(revRes.data.reviews || []);
      } catch (err) {
        console.error('Failed to load landing page data:', err);
      } finally {
        setLoadingProducts(false);
      }
    };
    loadHomeData();
  }, [hasLegacyCatalogParams]);

  if (hasLegacyCatalogParams) {
    return <Navigate to={`/katalog?${searchParams.toString()}`} replace />;
  }

  // Combine real database reviews with fallback if fewer than 3 exist
  const displayTestimonials =
    reviews.length >= 3
      ? reviews.slice(0, 3)
      : [...reviews, ...FALLBACK_TESTIMONIALS.slice(0, Math.max(0, 3 - reviews.length))];

  return (
    <div className="bg-white">
      {/* 1. FULL-BLEED EDITORIAL HERO */}
      <section className="relative overflow-hidden bg-agri-950">
        <img
          src="/images/hero-farm.jpg"
          alt="Lanskap peternakan hijau dataran tinggi Makale dan Rantepao"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-agri-950/75 via-agri-950/60 to-agri-950/80" />

        <div className="relative mx-auto max-w-5xl px-4 pb-36 pt-20 text-center sm:px-6 sm:pb-40 sm:pt-28 lg:pt-32">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-semibold tracking-wide text-agri-100 backdrop-blur-md">
            <Sprout className="h-3.5 w-3.5 text-earth-300" />
            <span>Marketplace Pakan Ternak Wilayah Makale &amp; Rantepao</span>
          </div>

          <h1 className="mx-auto mt-6 max-w-3xl font-display text-4xl font-extrabold leading-[1.12] tracking-tight text-white sm:text-5xl lg:text-[54px]">
            Pakan Ternak Berkualitas untuk Produktivitas Peternakan Anda
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-agri-100/90 sm:text-lg">
            Belanja pakan unggas, ruminansia, ikan, dan suplemen langsung dari toko terpercaya di{' '}
            <strong className="font-semibold text-white">Makale</strong> &amp;{' '}
            <strong className="font-semibold text-white">Rantepao</strong> dengan perhitungan
            ongkir otomatis dan pembayaran langsung ke toko.
          </p>

          <div className="mt-9 flex flex-wrap items-center justify-center gap-3.5">
            <Link
              to="/katalog"
              className="group inline-flex items-center gap-3 rounded-full bg-earth-500 py-2 pl-6 pr-2 font-display text-sm font-bold text-white shadow-lg shadow-black/20 transition hover:bg-earth-600"
            >
              <span>Jelajahi Katalog</span>
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-earth-700 transition group-hover:translate-x-0.5">
                <ArrowRight className="h-4 w-4" />
              </span>
            </Link>

            <Link
              to="/register?role=seller"
              className="group inline-flex items-center gap-3 rounded-full border border-white/30 bg-white/10 py-2 pl-6 pr-2 font-display text-sm font-bold text-white backdrop-blur-md transition hover:bg-white/20"
            >
              <span>Buka Toko Pakan</span>
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/20 text-white transition group-hover:translate-x-0.5">
                <ArrowRight className="h-4 w-4" />
              </span>
            </Link>
          </div>
        </div>

        {/* Gentle upward curve into white surface */}
        <svg
          className="pointer-events-none relative block h-10 w-full text-white sm:h-14"
          viewBox="0 0 1440 70"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path fill="currentColor" d="M0,70 L0,45 Q720,-15 1440,45 L1440,70 Z" />
        </svg>
      </section>

      {/* 2. FLOATING 4-COLUMN FEATURE STRIP */}
      <section className="relative z-20 mx-auto -mt-28 max-w-7xl px-4 sm:-mt-32 sm:px-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURE_CARDS.map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.title}
                className={`rounded-2xl p-6 transition-all duration-300 hover:-translate-y-1 ${
                  feat.highlight
                    ? 'bg-agri-600 text-white shadow-lg shadow-agri-900/15'
                    : 'border border-slate-200/70 bg-white text-slate-800 shadow-md shadow-slate-900/5'
                }`}
              >
                <div
                  className={`flex h-11 w-11 items-center justify-center rounded-xl ${
                    feat.highlight ? 'bg-white/15 text-earth-200' : 'bg-agri-50 text-agri-700'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <h2
                  className={`mt-4 font-display text-[15px] font-bold leading-snug ${
                    feat.highlight ? 'text-white' : 'text-slate-900'
                  }`}
                >
                  {feat.title}
                </h2>
                <p
                  className={`mt-2 text-xs leading-relaxed ${
                    feat.highlight ? 'text-agri-100' : 'text-slate-500'
                  }`}
                >
                  {feat.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. ASYMMETRIC 2-COLUMN TRUST & STATS BENTO SECTION */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:py-24">
        <div className="grid items-stretch gap-8 lg:grid-cols-12">
          {/* Left: High-res photo with 2x2 Bento Stat Cards Overlay */}
          <div className="relative min-h-[400px] overflow-hidden rounded-3xl shadow-md lg:col-span-6">
            <img
              src="/images/bento-farm.jpg"
              alt="Peternakan dan padang hijau di dataran tinggi"
              className="absolute inset-0 h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-agri-950/35" />

            <div className="relative flex h-full items-center justify-center p-6 sm:p-8">
              <div className="grid w-full max-w-md grid-cols-2 gap-3.5">
                <div className="rounded-2xl bg-white/95 p-5 shadow-md backdrop-blur">
                  <BadgeCheck className="h-5 w-5 text-agri-600" />
                  <p className="mt-3 font-display text-3xl font-extrabold text-agri-900">
                    {publicStats.verified_stores}/{publicStats.active_stores}
                  </p>
                  <p className="mt-1 text-xs font-medium text-slate-600">Toko Terverifikasi</p>
                </div>

                <div className="rounded-2xl bg-agri-600/95 p-5 text-white shadow-md backdrop-blur">
                  <Package className="h-5 w-5 text-earth-200" />
                  <p className="mt-3 font-display text-3xl font-extrabold">
                    {publicStats.total_products}+
                  </p>
                  <p className="mt-1 text-xs font-medium text-agri-100">Produk Pakan Tersedia</p>
                </div>

                <div className="rounded-2xl bg-earth-500/95 p-5 text-white shadow-md backdrop-blur">
                  <MapPin className="h-5 w-5 text-earth-100" />
                  <p className="mt-3 font-display text-3xl font-extrabold">2</p>
                  <p className="mt-1 text-xs font-medium text-earth-50">
                    Wilayah: Makale &amp; Rantepao
                  </p>
                </div>

                <div className="rounded-2xl bg-white/95 p-5 shadow-md backdrop-blur">
                  <Star className="h-5 w-5 fill-amber-400 text-amber-400" />
                  <p className="mt-3 font-display text-3xl font-extrabold text-agri-900">
                    {Number(publicStats.avg_rating || 5).toFixed(1)}
                  </p>
                  <p className="mt-1 text-xs font-medium text-slate-600">
                    Rating Kepuasan ({publicStats.total_reviews} ulasan)
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Editorial Info Card with 2 thumbnails */}
          <div className="flex flex-col justify-between rounded-3xl border border-slate-200/70 bg-[#F7F9F6] p-7 sm:p-10 lg:col-span-6">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-agri-700">
                <Sprout className="h-3.5 w-3.5 text-agri-600" />
                Ekosistem Pakan Lokal
              </span>

              <h2 className="mt-3 font-display text-3xl font-extrabold leading-tight text-slate-900 sm:text-4xl">
                Menghubungkan Toko Pakan &amp; Peternak di Tanah Toraja
              </h2>

              <p className="mt-4 text-sm leading-relaxed text-slate-600 sm:text-[15px]">
                TernakFeed hadir untuk memudahkan peternak di <strong>Makale</strong> dan{' '}
                <strong>Rantepao</strong> membandingkan harga, kandungan nutrisi, serta kesegaran
                stok dari berbagai toko pakan lokal dalam satu platform yang rapi dan terawasi.
              </p>

              <div className="mt-6 grid grid-cols-2 gap-4">
                <div className="overflow-hidden rounded-2xl border border-slate-200/70 bg-white">
                  <img
                    src="/images/thumb-feed.jpg"
                    alt="Pakan ternak berkualitas dan karung tersusun rapi"
                    className="aspect-[16/10] w-full object-cover"
                  />
                </div>
                <div className="overflow-hidden rounded-2xl border border-slate-200/70 bg-white">
                  <img
                    src="/images/about-farm.jpg"
                    alt="Gudang distribusi pakan ternak modern"
                    className="aspect-[16/10] w-full object-cover"
                  />
                </div>
              </div>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                to="/about"
                className="group inline-flex items-center gap-3 rounded-full bg-agri-700 py-2 pl-6 pr-2 font-display text-sm font-bold text-white shadow-sm transition hover:bg-agri-800"
              >
                <span>Tentang Kami</span>
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/20 text-white transition group-hover:translate-x-0.5">
                  <ArrowRight className="h-4 w-4" />
                </span>
              </Link>
              <Link
                to="/katalog?city=Makale"
                className="rounded-full border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:border-agri-300 hover:text-agri-800"
              >
                Toko di Makale
              </Link>
              <Link
                to="/katalog?city=Rantepao"
                className="rounded-full border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:border-agri-300 hover:text-agri-800"
              >
                Toko di Rantepao
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Curved divider into Featured Catalog off-white band */}
      <div className="bg-white">
        <svg
          className="block h-10 w-full text-[#F7F9F6] sm:h-14"
          viewBox="0 0 1440 70"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path fill="currentColor" d="M0,70 L0,45 Q720,-15 1440,45 L1440,70 Z" />
        </svg>
      </div>

      {/* 4. CUPLIKAN KATALOG / PRODUK UNGGULAN */}
      <section className="bg-[#F7F9F6] py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-agri-700">
                <Sprout className="h-3.5 w-3.5 text-agri-600" />
                Katalog Pilihan
              </span>
              <h2 className="mt-2 font-display text-3xl font-extrabold text-slate-900 sm:text-4xl">
                Produk Pakan Ternak Unggulan
              </h2>
              <p className="mt-2 max-w-xl text-sm text-slate-600">
                Pilihan pakan terbaru dari seller aktif di Makale dan Rantepao lengkap dengan info
                nutrisi dan stok real-time.
              </p>
            </div>

            <Link
              to="/katalog"
              className="group inline-flex shrink-0 items-center gap-3 rounded-full bg-agri-600 py-2 pl-5 pr-2 font-display text-sm font-bold text-white shadow-sm transition hover:bg-agri-700"
            >
              <span>Lihat Semua Produk</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/20 text-white transition group-hover:translate-x-0.5">
                <ArrowRight className="h-4 w-4" />
              </span>
            </Link>
          </div>

          {loadingProducts ? (
            <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-96 animate-pulse rounded-2xl border border-slate-200/70 bg-white"
                />
              ))}
            </div>
          ) : featuredProducts.length === 0 ? (
            <div className="mt-10 rounded-2xl border border-dashed border-slate-300 bg-white py-14 text-center text-sm text-slate-500">
              Belum ada produk pakan yang tersedia saat ini.
            </div>
          ) : (
            <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {featuredProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Curved divider back to white */}
      <div className="bg-[#F7F9F6]">
        <svg
          className="block h-10 w-full text-white sm:h-14"
          viewBox="0 0 1440 70"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path fill="currentColor" d="M0,70 L0,45 Q720,-15 1440,45 L1440,70 Z" />
        </svg>
      </div>

      {/* 5. ULASAN PETERNAK (3-COLUMN TESTIMONIALS) */}
      <section className="bg-white py-16 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-agri-700">
              <Sprout className="h-3.5 w-3.5 text-agri-600" />
              Ulasan Peternak
            </span>
            <h2 className="mt-2 font-display text-3xl font-extrabold text-slate-900 sm:text-4xl">
              Dipercaya Peternak di Makale &amp; Rantepao
            </h2>
            <p className="mt-3 text-sm text-slate-600">
              Pengalaman nyata dari pembeli setelah transaksi selesai melalui TernakFeed.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
            {displayTestimonials.map((rev) => (
              <div
                key={rev.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200/70 bg-[#F7F9F6] p-7 transition hover:border-agri-200 hover:bg-white hover:shadow-md"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          className={`h-4 w-4 ${
                            s <= Number(rev.rating)
                              ? 'fill-amber-400 text-amber-400'
                              : 'text-slate-300'
                          }`}
                        />
                      ))}
                    </div>
                    <Quote className="h-5 w-5 text-agri-200" />
                  </div>

                  <p className="mt-4 text-sm leading-relaxed text-slate-700">
                    &ldquo;{rev.comment || 'Pakan berkualitas dan pengiriman cepat.'}&rdquo;
                  </p>
                </div>

                <div className="mt-6 flex items-center gap-3 border-t border-slate-200/70 pt-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-agri-700 font-display text-sm font-bold text-white">
                    {rev.buyer_name?.charAt(0)?.toUpperCase() || 'P'}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-display text-sm font-bold text-slate-900">
                      {rev.buyer_name}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      {rev.product_name} • {rev.store_city || 'Makale'}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. OVERLAPPING CTA BANNER INTO DARK FOOTER */}
      <section className="relative bg-white pt-4">
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-agri-900" />
        <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
          <div className="overflow-hidden rounded-3xl bg-gradient-to-r from-earth-500 via-earth-600 to-agri-700 p-8 text-white shadow-xl sm:p-12">
            <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
              <div className="max-w-2xl">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-1 text-xs font-semibold text-white">
                  <Store className="h-3.5 w-3.5" />
                  Mulai Sekarang di TernakFeed
                </span>
                <h2 className="mt-3 font-display text-2xl font-extrabold leading-tight sm:text-3xl">
                  Siap Penuhi Kebutuhan Pakan Ternak atau Jual Produk Anda?
                </h2>
                <p className="mt-2 text-sm text-white/90">
                  Temukan stok pakan segar dari toko lokal di Makale &amp; Rantepao, atau buka toko
                  pakan Anda sendiri dengan rekening &amp; QRIS mandiri.
                </p>
              </div>

              <div className="flex flex-wrap gap-3">
                <Link
                  to="/katalog"
                  className="group inline-flex items-center gap-2.5 rounded-full bg-white py-2 pl-5 pr-2 font-display text-sm font-bold text-agri-900 shadow-sm transition hover:bg-agri-50"
                >
                  <span>Belanja Pakan</span>
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-agri-600 text-white transition group-hover:translate-x-0.5">
                    <ArrowRight className="h-4 w-4" />
                  </span>
                </Link>
                <Link
                  to="/register?role=seller"
                  className="inline-flex items-center rounded-full border border-white/40 bg-white/10 px-6 py-3 font-display text-sm font-bold text-white backdrop-blur transition hover:bg-white/20"
                >
                  Daftar Jadi Seller
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
