import { useState, useRef, useEffect } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  ShoppingCart,
  Store,
  ShieldCheck,
  Package,
  LogOut,
  Menu,
  X,
  User as UserIcon,
  MapPin,
  Mail,
  Phone,
  ChevronDown,
  ArrowUpRight,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import BrandLogo from './BrandLogo';

const NAV_ITEMS = [
  { to: '/', label: 'Home', end: true },
  { to: '/katalog', label: 'Katalog Produk', end: false },
  { to: '/about', label: 'About', end: false },
];

export default function Navbar() {
  const { user, store, cartCount, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    logout();
    setProfileOpen(false);
    setMobileOpen(false);
    navigate('/');
  };

  const dashboardLink =
    user?.role === 'admin'
      ? { to: '/admin/dashboard', label: 'Admin Dashboard', icon: ShieldCheck }
      : user?.role === 'seller'
        ? { to: '/seller/dashboard', label: 'Dashboard Toko', icon: Store }
        : { to: '/buyer/orders', label: 'Pesanan Saya', icon: Package };

  const DashboardIcon = dashboardLink.icon;

  return (
    <header className="sticky top-0 z-40">
      {/* Top Utility Bar */}
      <div className="border-b border-slate-200/70 bg-[#F7F9F6] text-xs text-slate-600">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-6">
          <div className="flex items-center gap-2 font-medium text-agri-800">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-agri-600" />
            <span>Melayani Pengiriman Pakan Ternak Wilayah Makale &amp; Rantepao</span>
          </div>
          <div className="hidden items-center gap-5 sm:flex">
            <span className="inline-flex items-center gap-1.5 text-slate-500">
              <Mail className="h-3.5 w-3.5 text-agri-600" />
              bantuan@ternakfeed.id
            </span>
            <span className="inline-flex items-center gap-1.5 text-slate-500">
              <Phone className="h-3.5 w-3.5 text-agri-600" />
              Layanan: 0811-0000-0001
            </span>
          </div>
        </div>
      </div>

      {/* Main White Navbar */}
      <div className="border-b border-slate-200/70 bg-white/95 shadow-[0_4px_20px_-10px_rgba(15,23,42,0.08)] backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          {/* Left: Brand */}
          <Link to="/" className="group flex shrink-0 items-center gap-2.5">
            <BrandLogo size="md" className="transition group-hover:scale-105" />
            <div className="leading-tight">
              <span className="block font-display text-lg font-extrabold tracking-tight text-agri-900">
                Ternak<span className="text-earth-600">Feed</span>
              </span>
              <span className="hidden text-[11px] font-medium text-slate-500 sm:block">
                Makale &amp; Rantepao
              </span>
            </div>
          </Link>

          {/* Center: 3 Primary Links */}
          <nav className="hidden items-center gap-1 md:flex" aria-label="Navigasi Utama">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `relative rounded-full px-4 py-2 font-display text-sm font-semibold transition ${
                    isActive
                      ? 'bg-agri-50 text-agri-800'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-agri-700'
                  }`
                }
              >
                {({ isActive }) => (
                  <span className="inline-flex items-center gap-1.5">
                    {isActive && <span className="h-1.5 w-1.5 rounded-full bg-agri-600" />}
                    {item.label}
                  </span>
                )}
              </NavLink>
            ))}
          </nav>

          {/* Right: Cart & Auth / Profile */}
          <div className="hidden items-center gap-2.5 md:flex">
            {(!user || user.role === 'buyer') && (
              <Link
                to="/cart"
                className="relative flex h-10 w-10 items-center justify-center rounded-full border border-slate-200/80 bg-white text-slate-700 transition hover:border-agri-300 hover:bg-agri-50 hover:text-agri-800"
                title="Keranjang Belanja"
                aria-label="Keranjang Belanja"
              >
                <ShoppingCart className="h-4 w-4" />
                {cartCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-earth-600 px-1 text-[10px] font-bold text-white shadow-sm">
                    {cartCount}
                  </span>
                )}
              </Link>
            )}

            {user ? (
              <div className="relative" ref={dropdownRef}>
                <button
                  type="button"
                  onClick={() => setProfileOpen((o) => !o)}
                  className="flex items-center gap-2.5 rounded-full border border-slate-200/80 bg-white py-1.5 pl-1.5 pr-3.5 text-left transition hover:border-agri-300 hover:bg-agri-50/40"
                >
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-agri-700 font-display text-xs font-bold text-white">
                    {user.name?.charAt(0)?.toUpperCase() || <UserIcon className="h-4 w-4" />}
                  </div>
                  <div className="max-w-[140px] leading-tight">
                    <p className="truncate font-display text-xs font-bold text-slate-900">
                      {user.role === 'seller' && store?.store_name ? store.store_name : user.name}
                    </p>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-agri-700">
                      {user.role}
                    </p>
                  </div>
                  <ChevronDown
                    className={`h-4 w-4 text-slate-400 transition ${profileOpen ? 'rotate-180' : ''}`}
                  />
                </button>

                {profileOpen && (
                  <div className="absolute right-0 mt-2 w-60 overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-2 shadow-xl">
                    <div className="border-b border-slate-100 px-3 py-2.5">
                      <p className="truncate font-display text-xs font-bold text-slate-900">
                        {user.name}
                      </p>
                      <p className="truncate text-[11px] text-slate-500">{user.email}</p>
                    </div>

                    <div className="py-1.5 space-y-0.5">
                      <Link
                        to={dashboardLink.to}
                        onClick={() => setProfileOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-agri-50 hover:text-agri-800"
                      >
                        <DashboardIcon className="h-4 w-4 text-agri-600" />
                        {dashboardLink.label}
                      </Link>
                      {user.role === 'buyer' && (
                        <Link
                          to="/cart"
                          onClick={() => setProfileOpen(false)}
                          className="flex items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-agri-50 hover:text-agri-800"
                        >
                          <span className="flex items-center gap-2.5">
                            <ShoppingCart className="h-4 w-4 text-earth-600" />
                            Keranjang Belanja
                          </span>
                          {cartCount > 0 && (
                            <span className="rounded-full bg-earth-100 px-2 py-0.5 text-[10px] font-bold text-earth-800">
                              {cartCount}
                            </span>
                          )}
                        </Link>
                      )}
                    </div>

                    <div className="border-t border-slate-100 pt-1.5">
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-50"
                      >
                        <LogOut className="h-4 w-4" />
                        Keluar Akun
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="rounded-full border border-slate-200 bg-white px-5 py-2 font-display text-sm font-semibold text-slate-700 transition hover:border-agri-400 hover:text-agri-700"
                >
                  Masuk
                </Link>
                <Link
                  to="/register"
                  className="group inline-flex items-center gap-2 rounded-full bg-agri-600 py-1.5 pl-5 pr-2 font-display text-sm font-semibold text-white shadow-sm transition hover:bg-agri-700"
                >
                  <span>Daftar</span>
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/20 text-white transition group-hover:translate-x-0.5">
                    <ArrowUpRight className="h-4 w-4" />
                  </span>
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Controls */}
          <div className="flex items-center gap-2 md:hidden">
            {(!user || user.role === 'buyer') && (
              <Link
                to="/cart"
                className="relative flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 text-slate-700"
                aria-label="Keranjang"
              >
                <ShoppingCart className="h-4 w-4" />
                {cartCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-earth-600 px-1 text-[10px] font-bold text-white">
                    {cartCount}
                  </span>
                )}
              </Link>
            )}
            <button
              type="button"
              onClick={() => setMobileOpen((o) => !o)}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 text-slate-700"
              aria-label="Menu"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-b border-slate-200 bg-white px-4 pb-5 pt-3 shadow-lg md:hidden">
          <nav className="space-y-1">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `block rounded-xl px-4 py-2.5 font-display text-sm font-semibold ${
                    isActive
                      ? 'bg-agri-50 text-agri-800'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="mt-4 border-t border-slate-100 pt-4">
            {user ? (
              <div className="space-y-2">
                <div className="rounded-xl bg-[#F7F9F6] px-3.5 py-2.5 text-xs">
                  <p className="font-display font-bold text-slate-900">{user.name}</p>
                  <p className="text-[11px] uppercase tracking-wider text-agri-700">{user.role}</p>
                </div>
                <Link
                  to={dashboardLink.to}
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2 rounded-full bg-agri-600 px-4 py-2.5 font-display text-sm font-semibold text-white"
                >
                  <DashboardIcon className="h-4 w-4" />
                  {dashboardLink.label}
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center justify-center gap-2 rounded-full border border-rose-200 px-4 py-2.5 text-sm font-semibold text-rose-600"
                >
                  <LogOut className="h-4 w-4" />
                  Keluar
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-full border border-slate-200 py-2.5 text-center font-display text-sm font-semibold text-slate-700"
                >
                  Masuk
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-full bg-agri-600 py-2.5 text-center font-display text-sm font-semibold text-white"
                >
                  Daftar
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
