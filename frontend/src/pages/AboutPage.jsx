import { Link } from 'react-router-dom';
import {
  Sprout,
  ChevronRight,
  MapPin,
  ShieldCheck,
  Search,
  ShoppingCart,
  QrCode,
  Truck,
  Store,
  BadgeCheck,
  Package,
  ClipboardCheck,
  ArrowRight,
  Mail,
  Phone,
} from 'lucide-react';

const BUYER_STEPS = [
  {
    icon: Search,
    title: 'Cari & Bandingkan Pakan',
    desc: 'Telusuri katalog berdasarkan kategori ternak, kandungan nutrisi, kedaluwarsa, dan kota Makale atau Rantepao.',
  },
  {
    icon: ShoppingCart,
    title: 'Checkout Multi-Toko Otomatis',
    desc: 'Tambahkan produk dari beberapa toko dalam satu keranjang; sistem menghitung berat dan ongkir secara terpisah per toko.',
  },
  {
    icon: QrCode,
    title: 'Bayar via Transfer Bank atau QRIS',
    desc: 'Transfer langsung ke rekening atau QRIS statis milik toko terkait, lalu unggah foto bukti pembayaran.',
  },
  {
    icon: Truck,
    title: 'Terima Pakan & Beri Ulasan',
    desc: 'Pantau pengiriman hingga selesai, lalu bagikan ulasan rating untuk membantu peternak lainnya.',
  },
];

const SELLER_STEPS = [
  {
    icon: Store,
    title: 'Daftar Toko Pakan Anda',
    desc: 'Buat akun Seller dan pilih wilayah operasional toko di Makale (Tana Toraja) atau Rantepao (Toraja Utara).',
  },
  {
    icon: BadgeCheck,
    title: 'Verifikasi oleh Admin Platform',
    desc: 'Admin meninjau kelayakan toko untuk memberikan lencana Toko Terverifikasi guna meningkatkan kepercayaan peternak.',
  },
  {
    icon: Package,
    title: 'Unggah Produk & Atur Rekening/QRIS',
    desc: 'Kelola stok, berat kemasan, tanggal kedaluwarsa, nomor WhatsApp, rekening bank statis, serta gambar QRIS toko Anda.',
  },
  {
    icon: ClipboardCheck,
    title: 'Verifikasi Bayar & Kirim Pesanan',
    desc: 'Periksa bukti pembayaran masuk dari Buyer, verifikasi lunas, dan perbarui status pengiriman secara transparan.',
  },
];

export default function AboutPage() {
  return (
    <div className="bg-white">
      {/* Editorial Header with Background Photo & Breadcrumb */}
      <section className="relative overflow-hidden bg-agri-950">
        <img
          src="/images/about-farm.jpg"
          alt="Fasilitas distribusi pakan ternak TernakFeed"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-agri-950/75 via-agri-950/65 to-agri-950/85" />

        <div className="relative mx-auto max-w-5xl px-4 py-20 text-center sm:px-6 lg:py-24">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-medium text-agri-100 backdrop-blur">
            <Link to="/" className="hover:text-white">
              Home
            </Link>
            <ChevronRight className="h-3.5 w-3.5 text-agri-300" />
            <span className="font-semibold text-white">About</span>
          </div>

          <h1 className="mx-auto mt-5 max-w-3xl font-display text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
            Membangun Rantai Pasok Pakan Ternak Lokal yang Transparan
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-agri-100/90 sm:text-base">
            TernakFeed adalah marketplace multi-seller khusus pakan ternak yang dirancang untuk
            menghubungkan toko serta distributor pakan dengan para peternak di{' '}
            <strong>Makale (Tana Toraja)</strong> dan <strong>Rantepao (Toraja Utara)</strong>.
          </p>
        </div>

        <svg
          className="pointer-events-none relative block h-10 w-full text-white sm:h-12"
          viewBox="0 0 1440 70"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path fill="currentColor" d="M0,70 L0,45 Q720,-15 1440,45 L1440,70 Z" />
        </svg>
      </section>

      {/* Story & Mission */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-24">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-agri-700">
              <Sprout className="h-3.5 w-3.5 text-agri-600" />
              Cerita &amp; Misi Platform
            </span>
            <h2 className="mt-3 font-display text-3xl font-extrabold leading-tight text-slate-900 sm:text-4xl">
              Mendukung Kemandirian Peternak Tana Toraja &amp; Toraja Utara
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-slate-600 sm:text-[15px]">
              Keberhasilan usaha peternakan unggas, ruminansia, maupun perikanan sangat ditentukan
              oleh ketersediaan pakan yang segar, tepat nutrisi, dan mudah diakses. Sebelumnya,
              peternak sering harus mendatangi banyak toko secara manual hanya untuk memeriksa
              ketersediaan stok atau membandingkan harga per karung.
            </p>
            <p className="mt-4 text-sm leading-relaxed text-slate-600 sm:text-[15px]">
              Melalui <strong>TernakFeed</strong>, seluruh informasi krusial—mulai dari kandungan
              protein, berat kemasan (kg), tanggal kedaluwarsa, hingga opsi pengiriman berbasis
              berat—disajikan secara terbuka. Pembayaran pun berlangsung langsung ke rekening bank
              atau QRIS statis milik masing-masing toko tanpa perantara yang rumit.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 lg:col-span-6">
            <div className="overflow-hidden rounded-3xl border border-slate-200/70 shadow-sm">
              <img
                src="/images/thumb-feed.jpg"
                alt="Pakan ternak segar dan nutrisi terjamin"
                className="h-full min-h-[240px] w-full object-cover"
              />
            </div>
            <div className="overflow-hidden rounded-3xl border border-slate-200/70 shadow-sm">
              <img
                src="/images/bento-farm.jpg"
                alt="Lingkungan peternakan sehat di Toraja"
                className="h-full min-h-[240px] w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* How It Works (2 Clear Tracks: Buyer & Seller) */}
      <section className="bg-[#F7F9F6] py-16 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-agri-700">
              <Sprout className="h-3.5 w-3.5 text-agri-600" />
              Cara Kerja Marketplace
            </span>
            <h2 className="mt-2 font-display text-3xl font-extrabold text-slate-900 sm:text-4xl">
              Alur Sederhana untuk Pembeli &amp; Penjual
            </h2>
          </div>

          <div className="mt-12 grid gap-8 lg:grid-cols-2">
            {/* Buyer Track */}
            <div className="rounded-3xl border border-slate-200/70 bg-white p-7 shadow-sm sm:p-8">
              <div className="inline-flex items-center gap-2 rounded-full bg-agri-50 px-4 py-1.5 font-display text-xs font-bold text-agri-800">
                <ShoppingCart className="h-3.5 w-3.5 text-agri-600" />
                Untuk Pembeli / Peternak
              </div>
              <div className="mt-6 space-y-5">
                {BUYER_STEPS.map((step, idx) => {
                  const Icon = step.icon;
                  return (
                    <div key={step.title} className="flex items-start gap-4">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-agri-50 text-agri-700">
                        <Icon className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-wider text-agri-600">
                          Langkah 0{idx + 1}
                        </p>
                        <h3 className="font-display text-sm font-bold text-slate-900">
                          {step.title}
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-slate-600">{step.desc}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Seller Track */}
            <div className="rounded-3xl border border-slate-200/70 bg-white p-7 shadow-sm sm:p-8">
              <div className="inline-flex items-center gap-2 rounded-full bg-earth-50 px-4 py-1.5 font-display text-xs font-bold text-earth-800">
                <Store className="h-3.5 w-3.5 text-earth-600" />
                Untuk Penjual / Toko Pakan
              </div>
              <div className="mt-6 space-y-5">
                {SELLER_STEPS.map((step, idx) => {
                  const Icon = step.icon;
                  return (
                    <div key={step.title} className="flex items-start gap-4">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-earth-50 text-earth-700">
                        <Icon className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-wider text-earth-600">
                          Langkah 0{idx + 1}
                        </p>
                        <h3 className="font-display text-sm font-bold text-slate-900">
                          {step.title}
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-slate-600">{step.desc}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Regional Coverage & Verification Standards */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-24">
        <div className="grid gap-6 md:grid-cols-3">
          <div className="rounded-2xl border border-slate-200/70 bg-white p-7 shadow-sm">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-agri-50 text-agri-700">
              <MapPin className="h-5 w-5" />
            </div>
            <h3 className="mt-4 font-display text-lg font-bold text-slate-900">
              Fokus Wilayah Makale
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Melayani peternak dan distributor pakan di Kecamatan Makale dan sekitarnya di
              Kabupaten Tana Toraja dengan opsi ambil di toko, kurir toko, dan kargo lokal.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/70 bg-white p-7 shadow-sm">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-earth-50 text-earth-700">
              <MapPin className="h-5 w-5" />
            </div>
            <h3 className="mt-4 font-display text-lg font-bold text-slate-900">
              Fokus Wilayah Rantepao
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Menghubungkan sentra pakan unggas, akuakultur, dan ruminansia di Rantepao, Kabupaten
              Toraja Utara secara langsung ke kandang peternak.
            </p>
          </div>

          <div className="rounded-2xl border border-agri-200 bg-agri-50/60 p-7 shadow-sm">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-agri-600 text-white">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <h3 className="mt-4 font-display text-lg font-bold text-agri-950">
              Standar Verifikasi Admin
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-700">
              Admin platform memverifikasi identitas toko, memberikan lencana{' '}
              <strong>Toko Terverifikasi</strong>, memoderasi katalog pakan, serta menindak toko
              yang melanggar standar kualitas.
            </p>
          </div>
        </div>

        {/* Contact & CTA */}
        <div className="mt-14 rounded-3xl border border-slate-200/70 bg-[#F7F9F6] p-8 sm:p-10">
          <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-center">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-agri-700">
                <Sprout className="h-3.5 w-3.5 text-agri-600" />
                Kontak &amp; Bergabung
              </span>
              <h2 className="mt-2 font-display text-2xl font-extrabold text-slate-900 sm:text-3xl">
                Butuh Bantuan atau Ingin Mendaftarkan Toko Pakan?
              </h2>
              <div className="mt-4 flex flex-wrap gap-5 text-sm text-slate-600">
                <span className="inline-flex items-center gap-2">
                  <Mail className="h-4 w-4 text-agri-600" />
                  bantuan@ternakfeed.id
                </span>
                <span className="inline-flex items-center gap-2">
                  <Phone className="h-4 w-4 text-agri-600" />
                  0811-0000-0001
                </span>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <Link
                to="/katalog"
                className="group inline-flex items-center gap-2.5 rounded-full bg-agri-600 py-2 pl-6 pr-2 font-display text-sm font-bold text-white shadow-sm transition hover:bg-agri-700"
              >
                <span>Jelajahi Katalog</span>
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/20 text-white transition group-hover:translate-x-0.5">
                  <ArrowRight className="h-4 w-4" />
                </span>
              </Link>
              <Link
                to="/register?role=seller"
                className="inline-flex items-center rounded-full border border-agri-600 bg-white px-6 py-3 font-display text-sm font-bold text-agri-700 transition hover:bg-agri-50"
              >
                Buka Toko Pakan
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
