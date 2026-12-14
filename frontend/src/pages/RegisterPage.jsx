import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { User, Store, AlertCircle, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ALLOWED_CITIES } from '../api/client';
import BrandLogo from '../components/BrandLogo';

export default function RegisterPage() {
  const [searchParams] = useSearchParams();
  const initialRole = searchParams.get('role') === 'seller' ? 'seller' : 'buyer';
  const { register } = useAuth();
  const navigate = useNavigate();

  const [role, setRole] = useState(initialRole);
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    address: '',
    store_name: '',
    city: 'Makale',
    whatsapp_number: '',
    description: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await register({ ...form, role });
      if (data.user.role === 'seller') navigate('/seller/dashboard');
      else navigate('/katalog');
    } catch (err) {
      setError(err.response?.data?.message || 'Registrasi gagal. Periksa kembali isian Anda.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl px-4 py-12 sm:py-16">
      <div className="rounded-3xl border border-slate-200/70 bg-white p-7 shadow-sm sm:p-9">
        <div className="text-center">
          <div className="mx-auto mb-3 flex justify-center">
            <BrandLogo size="lg" />
          </div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900 sm:text-3xl">
            Daftar Akun Baru
          </h1>
          <p className="mt-1.5 text-sm text-slate-500">
            Pilih peran sebagai Pembeli (Peternak) atau Penjual (Toko Pakan Makale &amp; Rantepao)
          </p>
        </div>

        {/* Role Selector (Buyer or Seller only) */}
        <div className="mt-7 grid grid-cols-2 gap-3.5">
          <button
            type="button"
            onClick={() => setRole('buyer')}
            className={`flex flex-col items-center gap-1.5 rounded-2xl border p-4 text-center transition ${
              role === 'buyer'
                ? 'border-agri-600 bg-agri-50/80 text-agri-900 shadow-sm'
                : 'border-slate-200/80 bg-white text-slate-600 hover:border-slate-300'
            }`}
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-agri-100/80 text-agri-700">
              <User className="h-5 w-5" />
            </div>
            <span className="mt-1 font-display text-sm font-bold">Buyer (Pembeli)</span>
            <span className="text-[11px] text-slate-500">Belanja pakan lintas toko</span>
          </button>

          <button
            type="button"
            onClick={() => setRole('seller')}
            className={`flex flex-col items-center gap-1.5 rounded-2xl border p-4 text-center transition ${
              role === 'seller'
                ? 'border-earth-600 bg-earth-50/80 text-earth-900 shadow-sm'
                : 'border-slate-200/80 bg-white text-slate-600 hover:border-slate-300'
            }`}
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-earth-100 text-earth-700">
              <Store className="h-5 w-5" />
            </div>
            <span className="mt-1 font-display text-sm font-bold">Seller (Toko Pakan)</span>
            <span className="text-[11px] text-slate-500">Jual pakan &amp; atur rekening/QRIS</span>
          </button>
        </div>

        {error && (
          <div className="mt-5 flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Nama Lengkap *
              </label>
              <input
                type="text"
                name="name"
                required
                value={form.name}
                onChange={handleChange}
                placeholder="Budi Santoso"
                className="w-full rounded-xl border border-slate-200 bg-[#F7F9F6] px-3.5 py-2.5 text-sm focus:border-agri-500 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">No. Telepon</label>
              <input
                type="text"
                name="phone"
                value={form.phone}
                onChange={handleChange}
                placeholder="081234567890"
                className="w-full rounded-xl border border-slate-200 bg-[#F7F9F6] px-3.5 py-2.5 text-sm focus:border-agri-500 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">Email *</label>
              <input
                type="email"
                name="email"
                required
                value={form.email}
                onChange={handleChange}
                placeholder="peternak@email.com"
                className="w-full rounded-xl border border-slate-200 bg-[#F7F9F6] px-3.5 py-2.5 text-sm focus:border-agri-500 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Password * (min. 6 karakter)
              </label>
              <input
                type="password"
                name="password"
                required
                minLength={6}
                value={form.password}
                onChange={handleChange}
                placeholder="••••••••"
                className="w-full rounded-xl border border-slate-200 bg-[#F7F9F6] px-3.5 py-2.5 text-sm focus:border-agri-500 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">Alamat Lengkap</label>
            <textarea
              name="address"
              rows={2}
              value={form.address}
              onChange={handleChange}
              placeholder="Alamat rumah / kandang di Makale atau Rantepao..."
              className="w-full rounded-xl border border-slate-200 bg-[#F7F9F6] px-3.5 py-2 text-sm focus:border-agri-500 focus:bg-white focus:outline-none"
            />
          </div>

          {/* Seller Specific Fields (City strictly Makale / Rantepao dropdown) */}
          {role === 'seller' && (
            <div className="space-y-4 rounded-2xl border border-earth-200/80 bg-earth-50/50 p-5">
              <p className="font-display text-xs font-bold uppercase tracking-wider text-earth-800">
                Informasi Toko Pakan
              </p>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Nama Toko *
                  </label>
                  <input
                    type="text"
                    name="store_name"
                    required={role === 'seller'}
                    value={form.store_name}
                    onChange={handleChange}
                    placeholder="CV Sumber Pakan Toraja"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-agri-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Kota Toko *
                  </label>
                  <select
                    name="city"
                    required={role === 'seller'}
                    value={form.city}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-800 focus:border-agri-500 focus:outline-none"
                  >
                    {ALLOWED_CITIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Nomor WhatsApp Toko * (cth: 081234567890)
                </label>
                <input
                  type="text"
                  name="whatsapp_number"
                  required={role === 'seller'}
                  value={form.whatsapp_number}
                  onChange={handleChange}
                  placeholder="081234567890"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-agri-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Deskripsi Singkat Toko
                </label>
                <textarea
                  name="description"
                  rows={2}
                  value={form.description}
                  onChange={handleChange}
                  placeholder="Distributor pakan unggas, konsentrat sapi, dan suplemen..."
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm focus:border-agri-500 focus:outline-none"
                />
              </div>

              <p className="text-[11px] leading-relaxed text-earth-700">
                Setelah mendaftar, Anda dapat melengkapi Rekening Bank Statis &amp; Upload Gambar
                QRIS di Dashboard Seller pada tab Pengaturan Toko &amp; Pembayaran.
              </p>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="group mt-2 flex w-full items-center justify-center gap-2.5 rounded-full bg-agri-600 py-3 font-display text-sm font-bold text-white shadow-sm transition hover:bg-agri-700 disabled:opacity-50"
          >
            <span>
              {loading
                ? 'Mendaftarkan...'
                : role === 'seller'
                  ? 'Daftar & Buka Toko Sekarang'
                  : 'Daftar Akun Buyer'}
            </span>
            <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-slate-500">
          Sudah punya akun?{' '}
          <Link to="/login" className="font-semibold text-agri-700 hover:underline">
            Masuk di sini
          </Link>
        </p>
      </div>
    </div>
  );
}
