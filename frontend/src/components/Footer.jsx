import { Link } from 'react-router-dom';
import { MapPin, Mail, Phone, ShieldCheck, ArrowUpRight } from 'lucide-react';
import BrandLogo from './BrandLogo';

export default function Footer() {
  return (
    <footer className="bg-agri-900 text-agri-100">
      <div className="mx-auto max-w-7xl px-4 pb-10 pt-16 sm:px-6">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-12">
          {/* Brand */}
          <div className="lg:col-span-4">
            <Link to="/" className="inline-flex items-center gap-3">
              <BrandLogo size="md" className="ring-white/30" />
              <span className="font-display text-xl font-extrabold tracking-tight text-white">
                Ternak<span className="text-earth-300">Feed</span>
              </span>
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-agri-200/90">
              Marketplace pakan ternak multi-seller terpercaya yang mempertemukan toko &amp;
              distributor pakan dengan peternak di wilayah Makale (Tana Toraja) dan Rantepao
              (Toraja Utara).
            </p>
            <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-medium text-agri-100">
              <ShieldCheck className="h-4 w-4 text-earth-300" />
              Verifikasi Toko &amp; Transaksi Transparan
            </div>
          </div>

          {/* Quick Links */}
          <div className="lg:col-span-3">
            <h3 className="font-display text-sm font-bold uppercase tracking-wider text-white">
              Navigasi Cepat
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-agri-200/90">
              <li>
                <Link to="/" className="transition hover:text-white">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/katalog" className="transition hover:text-white">
                  Katalog Produk
                </Link>
              </li>
              <li>
                <Link to="/about" className="transition hover:text-white">
                  Tentang Kami (About)
                </Link>
              </li>
              <li>
                <Link to="/register?role=seller" className="inline-flex items-center gap-1 transition hover:text-earth-300">
                  Buka Toko Pakan
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </li>
            </ul>
          </div>

          {/* Service Areas */}
          <div className="lg:col-span-2">
            <h3 className="font-display text-sm font-bold uppercase tracking-wider text-white">
              Wilayah Layanan
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-agri-200/90">
              <li>
                <Link
                  to="/katalog?city=Makale"
                  className="inline-flex items-center gap-1.5 transition hover:text-white"
                >
                  <MapPin className="h-3.5 w-3.5 text-earth-300" />
                  Makale (Tana Toraja)
                </Link>
              </li>
              <li>
                <Link
                  to="/katalog?city=Rantepao"
                  className="inline-flex items-center gap-1.5 transition hover:text-white"
                >
                  <MapPin className="h-3.5 w-3.5 text-earth-300" />
                  Rantepao (Toraja Utara)
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div className="lg:col-span-3">
            <h3 className="font-display text-sm font-bold uppercase tracking-wider text-white">
              Kontak &amp; Bantuan
            </h3>
            <ul className="mt-4 space-y-3 text-sm text-agri-200/90">
              <li className="flex items-start gap-2.5">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-earth-300" />
                <span>bantuan@ternakfeed.id</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-earth-300" />
                <span>0811-0000-0001 (Senin–Sabtu, 08.00–17.00 WITA)</span>
              </li>
              <li className="text-xs text-agri-300">
                Pembayaran langsung per toko melalui Transfer Bank Statis &amp; QRIS Statis.
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-6 text-xs text-agri-300 sm:flex-row">
          <p>© {new Date().getFullYear()} TernakFeed. Hak cipta dilindungi.</p>
          <p>Ekosistem Digital Pakan Ternak — Makale &amp; Rantepao</p>
        </div>
      </div>
    </footer>
  );
}
