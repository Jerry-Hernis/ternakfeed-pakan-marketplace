import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, AlertCircle, ShieldCheck, Store, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import BrandLogo from '../components/BrandLogo';

const DEMO_ACCOUNTS = [
  {
    label: 'Admin Platform',
    email: 'admin@pakanmarket.id',
    pass: 'Admin123!',
    icon: ShieldCheck,
    cls: 'border-slate-200 bg-[#F7F9F6] text-slate-800 hover:border-agri-300 hover:bg-agri-50/60',
  },
  {
    label: 'Seller 1 (Makale • Terverifikasi)',
    email: 'seller.jaya@pakanmarket.id',
    pass: 'Seller123!',
    icon: Store,
    cls: 'border-slate-200 bg-[#F7F9F6] text-slate-800 hover:border-agri-300 hover:bg-agri-50/60',
  },
  {
    label: 'Seller 2 (Rantepao • Belum Verified)',
    email: 'seller.makmur@pakanmarket.id',
    pass: 'Seller123!',
    icon: Store,
    cls: 'border-slate-200 bg-[#F7F9F6] text-slate-800 hover:border-earth-300 hover:bg-earth-50/60',
  },
  {
    label: 'Buyer (Budi Santoso • Makale)',
    email: 'buyer.budi@pakanmarket.id',
    pass: 'Buyer123!',
    icon: User,
    cls: 'border-slate-200 bg-[#F7F9F6] text-slate-800 hover:border-agri-300 hover:bg-agri-50/60',
  },
];

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await login(email, password);
      if (data.user.role === 'admin') navigate('/admin/dashboard');
      else if (data.user.role === 'seller') navigate('/seller/dashboard');
      else navigate('/katalog');
    } catch (err) {
      setError(err.response?.data?.message || 'Login gagal. Periksa kembali email & password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[78vh] max-w-md flex-col justify-center px-4 py-12">
      <div className="rounded-3xl border border-slate-200/70 bg-white p-8 shadow-sm">
        <div className="mb-7 text-center">
          <div className="mx-auto flex justify-center">
            <BrandLogo size="xl" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-extrabold text-slate-900">
            Masuk ke TernakFeed
          </h1>
          <p className="mt-1.5 text-sm text-slate-500">
            Akses pesanan pakan, toko seller, atau panel admin
          </p>
        </div>

        {error && (
          <div className="mb-5 flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@email.com"
              className="w-full rounded-xl border border-slate-200 bg-[#F7F9F6] px-3.5 py-2.5 text-sm focus:border-agri-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-slate-200 bg-[#F7F9F6] px-3.5 py-2.5 text-sm focus:border-agri-500 focus:bg-white focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="group flex w-full items-center justify-center gap-2 rounded-full bg-agri-600 py-3 font-display text-sm font-bold text-white shadow-sm transition hover:bg-agri-700 disabled:opacity-50"
          >
            <span>{loading ? 'Memproses...' : 'Masuk Sekarang'}</span>
            <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-slate-500">
          Belum punya akun?{' '}
          <Link to="/register" className="font-semibold text-agri-700 hover:underline">
            Daftar sebagai Buyer atau Seller
          </Link>
        </p>

        {/* Quick Demo Login Fill */}
        <div className="mt-7 border-t border-slate-100 pt-5">
          <p className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Isi Cepat Akun Demo
          </p>
          <div className="space-y-2">
            {DEMO_ACCOUNTS.map((acc) => {
              const Icon = acc.icon;
              return (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => {
                    setEmail(acc.email);
                    setPassword(acc.pass);
                    setError('');
                  }}
                  className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left text-xs font-semibold transition ${acc.cls}`}
                >
                  <span className="flex items-center gap-2">
                    <Icon className="h-3.5 w-3.5 text-agri-600" />
                    <span>{acc.label}</span>
                  </span>
                  <span className="font-mono text-[10px] text-slate-500">{acc.email}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
