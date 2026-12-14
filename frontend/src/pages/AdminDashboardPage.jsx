import { useEffect, useState, useCallback } from 'react';
import {
  ShieldCheck,
  Store,
  Layers,
  Package,
  ClipboardList,
  Users,
  BadgeCheck,
  Ban,
  CheckCircle2,
  Trash2,
  Plus,
  Pencil,
  TrendingUp,
  X,
} from 'lucide-react';
import api, {
  formatDate,
  formatRupiah,
  ORDER_STATUS_META,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_META,
} from '../api/client';

export default function AdminDashboardPage() {
  const [activeTab, setActiveTab] = useState('stores');
  const [stats, setStats] = useState(null);
  const [stores, setStores] = useState([]);
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const [catName, setCatName] = useState('');
  const [editingCat, setEditingCat] = useState(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [statsRes, storesRes, catsRes, prodsRes, ordsRes] = await Promise.all([
        api.get('/admin/stats'),
        api.get('/admin/stores'),
        api.get('/categories'),
        api.get('/admin/products'),
        api.get('/admin/orders'),
      ]);
      setStats(statsRes.data.stats);
      setStores(storesRes.data.stores || []);
      setCategories(catsRes.data.categories || []);
      setProducts(prodsRes.data.products || []);
      setOrders(ordsRes.data.orders || []);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Gagal memuat data Admin.',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const notify = (type, text) => setFeedback({ type, text });

  const handleToggleStore = async (storeId, patch) => {
    try {
      const { data } = await api.patch(`/admin/stores/${storeId}`, patch);
      notify('success', data.message);
      await loadAll();
    } catch (err) {
      notify('error', err.response?.data?.message || 'Gagal mengubah status toko.');
    }
  };

  const handleSaveCategory = async (e) => {
    e.preventDefault();
    if (!catName.trim()) return;
    try {
      if (editingCat) {
        const { data } = await api.put(`/admin/categories/${editingCat.id}`, {
          name: catName.trim(),
        });
        notify('success', data.message);
      } else {
        const { data } = await api.post('/admin/categories', { name: catName.trim() });
        notify('success', data.message);
      }
      setCatName('');
      setEditingCat(null);
      await loadAll();
    } catch (err) {
      notify('error', err.response?.data?.message || 'Gagal menyimpan kategori.');
    }
  };

  const handleDeleteCategory = async (cat) => {
    if (!window.confirm(`Hapus kategori "${cat.name}"?`)) return;
    try {
      const { data } = await api.delete(`/admin/categories/${cat.id}`);
      notify('success', data.message);
      await loadAll();
    } catch (err) {
      notify('error', err.response?.data?.message || 'Gagal menghapus kategori.');
    }
  };

  const handleDeleteProduct = async (prod) => {
    if (!window.confirm(`Moderasi & hapus produk "${prod.name}" milik ${prod.store_name}?`)) return;
    try {
      const { data } = await api.delete(`/admin/products/${prod.id}`);
      notify('success', data.message);
      await loadAll();
    } catch (err) {
      notify('error', err.response?.data?.message || 'Gagal menghapus produk.');
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12">
        <div className="h-72 animate-pulse rounded-3xl border border-slate-200/70 bg-white" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="mb-7 flex items-center gap-3.5">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-agri-800 text-white shadow-sm">
          <ShieldCheck className="h-6 w-6" />
        </div>
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900 sm:text-3xl">
            Dashboard Admin Platform
          </h1>
          <p className="text-sm text-slate-500">
            Pengawasan marketplace pakan ternak Makale &amp; Rantepao, verifikasi toko, kategori,
            moderasi produk, dan pesanan lintas seller.
          </p>
        </div>
      </div>

      {feedback.text && (
        <div
          className={`mb-5 flex items-center justify-between gap-2 rounded-2xl border px-4 py-3 text-sm font-medium ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-rose-200 bg-rose-50 text-rose-700'
          }`}
        >
          <span>{feedback.text}</span>
          <button onClick={() => setFeedback({ type: '', text: '' })}>
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* KPI Cards */}
      {stats && (
        <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200/70 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-500">
              <span>GMV Lunas</span>
              <TrendingUp className="h-4 w-4 text-agri-600" />
            </div>
            <p className="mt-2.5 font-display text-2xl font-extrabold text-agri-800">
              {formatRupiah(stats.total_gmv)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {stats.paid_orders} order lunas • {stats.completed_orders} selesai
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/70 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-500">
              <span>Toko Seller</span>
              <Store className="h-4 w-4 text-agri-600" />
            </div>
            <p className="mt-2.5 font-display text-2xl font-extrabold text-slate-900">
              {stats.total_stores}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {stats.verified_stores} terverifikasi • {stats.suspended_stores} suspended
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/70 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-500">
              <span>Produk &amp; Kategori</span>
              <Package className="h-4 w-4 text-earth-600" />
            </div>
            <p className="mt-2.5 font-display text-2xl font-extrabold text-slate-900">
              {stats.total_products}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Tersebar di {stats.total_categories} kategori pakan
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/70 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-500">
              <span>Pengguna &amp; Order</span>
              <Users className="h-4 w-4 text-agri-600" />
            </div>
            <p className="mt-2.5 font-display text-2xl font-extrabold text-slate-900">
              {stats.total_orders} Order
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {stats.total_buyers} Buyer • {stats.total_sellers} Seller
            </p>
          </div>
        </div>
      )}

      {/* Pill Tabs */}
      <div className="mb-7 flex flex-wrap gap-2">
        {[
          { key: 'stores', label: `Manajemen Toko (${stores.length})`, icon: Store },
          { key: 'categories', label: `Kategori Pakan (${categories.length})`, icon: Layers },
          { key: 'products', label: `Moderasi Produk (${products.length})`, icon: Package },
          { key: 'orders', label: `Semua Pesanan (${orders.length})`, icon: ClipboardList },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              type="button"
              key={t.key}
              onClick={() => setActiveTab(t.key)}
              className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 font-display text-sm font-semibold transition ${
                activeTab === t.key
                  ? 'bg-agri-800 text-white shadow-sm'
                  : 'border border-slate-200/80 bg-white text-slate-600 hover:bg-agri-50'
              }`}
            >
              <Icon className="h-4 w-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: MANAJEMEN TOKO */}
      {activeTab === 'stores' && (
        <div className="overflow-x-auto rounded-3xl border border-slate-200/70 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-100 bg-[#F7F9F6] text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Toko &amp; Pemilik</th>
                <th className="px-4 py-3.5">Kota &amp; WA</th>
                <th className="px-4 py-3.5">Pembayaran</th>
                <th className="px-4 py-3.5">Statistik</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Aksi Admin</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {stores.map((st) => (
                <tr key={st.id} className="hover:bg-[#F7F9F6]/60">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-1.5 font-display font-bold text-slate-900">
                      <span>{st.store_name}</span>
                      {Boolean(st.is_verified) && (
                        <BadgeCheck className="h-4 w-4 text-agri-600" />
                      )}
                    </div>
                    <p className="text-xs text-slate-500">
                      {st.owner_name} ({st.owner_email})
                    </p>
                  </td>
                  <td className="px-4 py-4 text-xs">
                    <p className="font-semibold text-slate-800">{st.city}</p>
                    <p className="text-slate-500">{st.whatsapp_number || '-'}</p>
                  </td>
                  <td className="px-4 py-4 text-xs text-slate-600">
                    <p>
                      {st.bank_name
                        ? `${st.bank_name} • ${st.bank_account_number}`
                        : 'Belum ada Bank'}
                    </p>
                    <p>{st.qris_image_url ? 'QRIS: Aktif' : 'QRIS: Belum'}</p>
                  </td>
                  <td className="px-4 py-4 text-xs text-slate-600">
                    <p>{st.product_count} produk</p>
                    <p>{st.order_count} pesanan</p>
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex flex-col gap-1">
                      <span
                        className={`inline-flex w-fit rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          Boolean(st.is_verified)
                            ? 'bg-agri-50 text-agri-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {Boolean(st.is_verified) ? 'Terverifikasi' : 'Belum Verified'}
                      </span>
                      <span
                        className={`inline-flex w-fit rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase ${
                          st.status === 'active'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-rose-100 text-rose-700'
                        }`}
                      >
                        {st.status}
                      </span>
                    </div>
                  </td>
                  <td className="px-5 py-4 text-right">
                    <div className="inline-flex flex-wrap justify-end gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          handleToggleStore(st.id, { is_verified: !Boolean(st.is_verified) })
                        }
                        className={`inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                          Boolean(st.is_verified)
                            ? 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                            : 'bg-agri-600 text-white hover:bg-agri-700'
                        }`}
                      >
                        <BadgeCheck className="h-3.5 w-3.5" />
                        {Boolean(st.is_verified) ? 'Cabut Verified' : 'Verifikasi Toko'}
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          handleToggleStore(st.id, {
                            status: st.status === 'active' ? 'suspended' : 'active',
                          })
                        }
                        className={`inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                          st.status === 'active'
                            ? 'border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                            : 'bg-agri-600 text-white hover:bg-agri-700'
                        }`}
                      >
                        {st.status === 'active' ? (
                          <>
                            <Ban className="h-3.5 w-3.5" /> Suspend
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="h-3.5 w-3.5" /> Aktifkan
                          </>
                        )}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 2: KATEGORI PAKAN */}
      {activeTab === 'categories' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleSaveCategory}
            className="h-fit rounded-3xl border border-slate-200/70 bg-white p-6 shadow-sm lg:col-span-4"
          >
            <h2 className="font-display text-base font-extrabold text-slate-900">
              {editingCat ? `Edit Kategori: ${editingCat.name}` : 'Tambah Kategori Pakan'}
            </h2>
            <div className="mt-4">
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Nama Kategori *
              </label>
              <input
                type="text"
                required
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                placeholder="mis. Pakan Babi & Ternak Potong"
                className="w-full rounded-xl border border-slate-200 bg-[#F7F9F6] px-3.5 py-2.5 text-sm focus:border-agri-500 focus:bg-white focus:outline-none"
              />
            </div>
            <div className="mt-4 flex gap-2">
              {editingCat && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingCat(null);
                    setCatName('');
                  }}
                  className="rounded-full border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600"
                >
                  Batal
                </button>
              )}
              <button
                type="submit"
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-agri-600 py-2.5 font-display text-xs font-bold text-white transition hover:bg-agri-700"
              >
                <Plus className="h-4 w-4" />
                {editingCat ? 'Simpan Perubahan' : 'Tambah Kategori'}
              </button>
            </div>
          </form>

          <div className="overflow-x-auto rounded-3xl border border-slate-200/70 bg-white shadow-sm lg:col-span-8">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-[#F7F9F6] text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Nama Kategori</th>
                  <th className="px-4 py-3.5">Slug</th>
                  <th className="px-4 py-3.5">Jumlah Produk</th>
                  <th className="px-5 py-3.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {categories.map((cat) => (
                  <tr key={cat.id} className="hover:bg-[#F7F9F6]/60">
                    <td className="px-5 py-3.5 font-display font-bold text-slate-900">{cat.name}</td>
                    <td className="px-4 py-3.5 font-mono text-xs text-slate-500">{cat.slug}</td>
                    <td className="px-4 py-3.5 text-xs font-semibold">{cat.product_count} produk</td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCat(cat);
                            setCatName(cat.name);
                          }}
                          className="rounded-full border border-slate-200 p-2 text-slate-600 hover:bg-agri-50 hover:text-agri-700"
                          title="Edit"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCategory(cat)}
                          className="rounded-full border border-slate-200 p-2 text-slate-600 hover:bg-rose-50 hover:text-rose-600"
                          title="Hapus"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: MODERASI PRODUK */}
      {activeTab === 'products' && (
        <div className="overflow-x-auto rounded-3xl border border-slate-200/70 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-100 bg-[#F7F9F6] text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Produk</th>
                <th className="px-4 py-3.5">Toko</th>
                <th className="px-4 py-3.5">Kategori</th>
                <th className="px-4 py-3.5">Harga &amp; Berat</th>
                <th className="px-4 py-3.5">Stok</th>
                <th className="px-5 py-3.5 text-right">Moderasi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {products.map((p) => (
                <tr key={p.id} className="hover:bg-[#F7F9F6]/60">
                  <td className="px-5 py-3.5">
                    <p className="font-display font-bold text-slate-900">{p.name}</p>
                    <p className="text-xs text-slate-500">{p.brand}</p>
                  </td>
                  <td className="px-4 py-3.5 text-xs">
                    <p className="font-semibold text-slate-800">{p.store_name}</p>
                    <p className="text-slate-500">
                      {p.city} •{' '}
                      <span
                        className={
                          p.store_status === 'active' ? 'text-agri-700' : 'text-rose-600'
                        }
                      >
                        {p.store_status}
                      </span>
                    </p>
                  </td>
                  <td className="px-4 py-3.5 text-xs font-semibold text-agri-800">
                    {p.category_name}
                  </td>
                  <td className="px-4 py-3.5 text-xs">
                    <p className="font-display font-bold text-slate-900">{formatRupiah(p.price)}</p>
                    <p className="text-slate-500">{Number(p.weight_kg)} kg</p>
                  </td>
                  <td className="px-4 py-3.5 text-xs font-bold">{p.stock}</td>
                  <td className="px-5 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => handleDeleteProduct(p)}
                      className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-3.5 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Hapus Produk
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 4: SEMUA PESANAN */}
      {activeTab === 'orders' && (
        <div className="overflow-x-auto rounded-3xl border border-slate-200/70 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-100 bg-[#F7F9F6] text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Kode Order</th>
                <th className="px-4 py-3.5">Buyer</th>
                <th className="px-4 py-3.5">Toko Seller</th>
                <th className="px-4 py-3.5">Pembayaran</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {orders.map((o) => {
                const payBadge =
                  PAYMENT_STATUS_META[o.payment_status] || PAYMENT_STATUS_META.unpaid;
                const ordBadge = ORDER_STATUS_META[o.status] || ORDER_STATUS_META.pending;
                return (
                  <tr key={o.id} className="hover:bg-[#F7F9F6]/60">
                    <td className="px-5 py-3.5">
                      <p className="font-mono text-xs font-bold text-agri-900">{o.order_code}</p>
                      <p className="text-[11px] text-slate-400">{formatDate(o.created_at)}</p>
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      <p className="font-display font-bold text-slate-800">{o.buyer_name}</p>
                      <p className="text-slate-500">{o.buyer_email}</p>
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      <p className="font-display font-bold text-slate-800">{o.store_name}</p>
                      <p className="text-slate-500">{o.store_city}</p>
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      <span
                        className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${payBadge.cls}`}
                      >
                        {payBadge.label}
                      </span>
                      <p className="mt-1 text-[11px] text-slate-500">
                        {PAYMENT_METHOD_LABELS[o.payment_method]}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${ordBadge.cls}`}
                      >
                        {ordBadge.label}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right font-display font-extrabold text-agri-800">
                      {formatRupiah(o.total_amount)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
