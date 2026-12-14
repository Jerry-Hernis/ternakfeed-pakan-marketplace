import { useEffect, useState, useCallback } from 'react';
import {
  Package,
  ClipboardList,
  Settings,
  Plus,
  Pencil,
  Trash2,
  BadgeCheck,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Eye,
  Upload,
  CreditCard,
  QrCode,
  Store,
  X,
} from 'lucide-react';
import api, {
  ALLOWED_CITIES,
  assetUrl,
  formatDate,
  formatDateInput,
  formatRupiah,
  ORDER_STATUS_META,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_META,
  SHIPPING_LABELS,
} from '../api/client';
import { useAuth } from '../context/AuthContext';

const EMPTY_PRODUCT = {
  name: '',
  brand: '',
  category_id: '',
  price: '',
  weight_kg: '',
  stock: '',
  expired_date: '',
  nutrition_info: '',
  description: '',
};

export default function SellerDashboardPage() {
  const { setStore: setGlobalStore } = useAuth();
  const [activeTab, setActiveTab] = useState('products');

  const [store, setStore] = useState(null);
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [productForm, setProductForm] = useState(EMPTY_PRODUCT);
  const [productImageFile, setProductImageFile] = useState(null);
  const [productImagePreview, setProductImagePreview] = useState('');
  const [savingProduct, setSavingProduct] = useState(false);

  const [previewProofUrl, setPreviewProofUrl] = useState('');

  const [storeForm, setStoreForm] = useState({
    store_name: '',
    city: 'Makale',
    description: '',
    whatsapp_number: '',
    bank_name: '',
    bank_account_number: '',
    bank_account_holder: '',
  });
  const [qrisFile, setQrisFile] = useState(null);
  const [qrisPreview, setQrisPreview] = useState('');
  const [savingStore, setSavingStore] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [storeRes, catRes, prodRes, ordRes] = await Promise.all([
        api.get('/seller/store'),
        api.get('/categories'),
        api.get('/products/seller/mine'),
        api.get('/orders/seller'),
      ]);
      const st = storeRes.data.store;
      setStore(st);
      setGlobalStore(st);
      setStoreForm({
        store_name: st.store_name || '',
        city: ALLOWED_CITIES.includes(st.city) ? st.city : 'Makale',
        description: st.description || '',
        whatsapp_number: st.whatsapp_number || '',
        bank_name: st.bank_name || '',
        bank_account_number: st.bank_account_number || '',
        bank_account_holder: st.bank_account_holder || '',
      });
      setQrisPreview(st.qris_image_url ? assetUrl(st.qris_image_url) : '');
      setCategories(catRes.data.categories || []);
      setProducts(prodRes.data.products || []);
      setOrders(ordRes.data.orders || []);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Gagal memuat dashboard seller.',
      });
    } finally {
      setLoading(false);
    }
  }, [setGlobalStore]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const showMsg = (type, text) => {
    setFeedback({ type, text });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openCreateProduct = () => {
    setEditingProduct(null);
    setProductForm({
      ...EMPTY_PRODUCT,
      category_id: categories[0]?.id ? String(categories[0].id) : '',
    });
    setProductImageFile(null);
    setProductImagePreview('');
    setProductModalOpen(true);
  };

  const openEditProduct = (p) => {
    setEditingProduct(p);
    setProductForm({
      name: p.name || '',
      brand: p.brand || '',
      category_id: String(p.category_id || ''),
      price: String(p.price || ''),
      weight_kg: String(p.weight_kg || ''),
      stock: String(p.stock ?? ''),
      expired_date: formatDateInput(p.expired_date),
      nutrition_info: p.nutrition_info || '',
      description: p.description || '',
    });
    setProductImageFile(null);
    setProductImagePreview(p.image_url ? assetUrl(p.image_url) : '');
    setProductModalOpen(true);
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    setSavingProduct(true);
    try {
      const fd = new FormData();
      Object.entries(productForm).forEach(([k, v]) => fd.append(k, v));
      if (productImageFile) fd.append('image', productImageFile);

      if (editingProduct) {
        const { data } = await api.put(`/products/${editingProduct.id}`, fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        showMsg('success', data.message);
      } else {
        const { data } = await api.post('/products', fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        showMsg('success', data.message);
      }
      setProductModalOpen(false);
      await loadAll();
    } catch (err) {
      showMsg('error', err.response?.data?.message || 'Gagal menyimpan produk.');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleDeleteProduct = async (productId, name) => {
    if (!window.confirm(`Hapus produk "${name}"?`)) return;
    try {
      const { data } = await api.delete(`/products/${productId}`);
      showMsg('success', data.message);
      await loadAll();
    } catch (err) {
      showMsg('error', err.response?.data?.message || 'Gagal menghapus produk.');
    }
  };

  const handleVerifyPayment = async (orderId, decision) => {
    try {
      const { data } = await api.patch(`/orders/${orderId}/payment-verify`, {
        payment_status: decision,
      });
      showMsg('success', data.message);
      await loadAll();
    } catch (err) {
      showMsg('error', err.response?.data?.message || 'Gagal memverifikasi pembayaran.');
    }
  };

  const handleUpdateOrderStatus = async (orderId, status) => {
    try {
      const { data } = await api.patch(`/orders/${orderId}/status`, { status });
      showMsg('success', data.message);
      await loadAll();
    } catch (err) {
      showMsg('error', err.response?.data?.message || 'Gagal memperbarui status pesanan.');
    }
  };

  const handleSaveStore = async (e) => {
    e.preventDefault();
    setSavingStore(true);
    try {
      const fd = new FormData();
      Object.entries(storeForm).forEach(([k, v]) => fd.append(k, v));
      if (qrisFile) fd.append('qris_image', qrisFile);

      const { data } = await api.put('/seller/store', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setStore(data.store);
      setGlobalStore(data.store);
      setQrisFile(null);
      setQrisPreview(data.store.qris_image_url ? assetUrl(data.store.qris_image_url) : '');
      showMsg('success', data.message);
    } catch (err) {
      showMsg('error', err.response?.data?.message || 'Gagal menyimpan pengaturan toko.');
    } finally {
      setSavingStore(false);
    }
  };

  const waitingVerifyCount = orders.filter((o) => o.payment_status === 'waiting_verification').length;

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12">
        <div className="h-72 animate-pulse rounded-3xl border border-slate-200/70 bg-white" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      {/* Store Header Card */}
      <div className="mb-7 rounded-3xl border border-slate-200/70 bg-white p-6 shadow-sm sm:p-7">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-agri-600 text-white">
              <Store className="h-7 w-7" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-2xl font-extrabold text-slate-900">
                  {store?.store_name}
                </h1>
                {Boolean(store?.is_verified) ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-agri-50 px-3 py-0.5 text-xs font-semibold text-agri-700">
                    <BadgeCheck className="h-3.5 w-3.5 text-agri-600" />
                    Toko Terverifikasi
                  </span>
                ) : (
                  <span className="rounded-full bg-amber-100 px-3 py-0.5 text-xs font-semibold text-amber-800">
                    Menunggu Verifikasi Admin
                  </span>
                )}
                <span
                  className={`rounded-full px-3 py-0.5 text-xs font-semibold uppercase ${
                    store?.status === 'active'
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-rose-100 text-rose-700'
                  }`}
                >
                  {store?.status}
                </span>
              </div>
              <p className="mt-1.5 text-sm text-slate-500">
                Kota: <strong className="text-slate-700">{store?.city}</strong> • WhatsApp:{' '}
                <strong className="text-slate-700">{store?.whatsapp_number || '-'}</strong> • Bank:{' '}
                <strong className="text-slate-700">
                  {store?.bank_name
                    ? `${store.bank_name} (${store.bank_account_number})`
                    : 'Belum diatur'}
                </strong>{' '}
                • QRIS:{' '}
                <strong className="text-slate-700">
                  {store?.qris_image_url ? 'Aktif' : 'Belum diunggah'}
                </strong>
              </p>
            </div>
          </div>

          <div className="flex gap-3 text-center">
            <div className="rounded-2xl border border-slate-200/70 bg-[#F7F9F6] px-5 py-2.5">
              <p className="font-display text-xl font-extrabold text-agri-800">{products.length}</p>
              <p className="text-[11px] font-medium text-slate-500">Produk</p>
            </div>
            <div className="rounded-2xl border border-slate-200/70 bg-[#F7F9F6] px-5 py-2.5">
              <p className="font-display text-xl font-extrabold text-earth-700">{orders.length}</p>
              <p className="text-[11px] font-medium text-slate-500">Pesanan</p>
            </div>
          </div>
        </div>

        {store?.status === 'suspended' && (
          <div className="mt-4 flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            Toko Anda sedang disuspend oleh Admin. Produk tidak tampil di katalog publik hingga
            diaktifkan kembali.
          </div>
        )}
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

      {/* Tabs */}
      <div className="mb-7 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setActiveTab('products')}
          className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 font-display text-sm font-semibold transition ${
            activeTab === 'products'
              ? 'bg-agri-700 text-white shadow-sm'
              : 'border border-slate-200/80 bg-white text-slate-600 hover:bg-agri-50'
          }`}
        >
          <Package className="h-4 w-4" />
          Produk Saya ({products.length})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('orders')}
          className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 font-display text-sm font-semibold transition ${
            activeTab === 'orders'
              ? 'bg-agri-700 text-white shadow-sm'
              : 'border border-slate-200/80 bg-white text-slate-600 hover:bg-agri-50'
          }`}
        >
          <ClipboardList className="h-4 w-4" />
          Pesanan Masuk ({orders.length})
          {waitingVerifyCount > 0 && (
            <span className="rounded-full bg-earth-500 px-2 py-0.5 text-[11px] font-bold text-white">
              {waitingVerifyCount} cek bayar
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('settings')}
          className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 font-display text-sm font-semibold transition ${
            activeTab === 'settings'
              ? 'bg-agri-700 text-white shadow-sm'
              : 'border border-slate-200/80 bg-white text-slate-600 hover:bg-agri-50'
          }`}
        >
          <Settings className="h-4 w-4" />
          Pengaturan Toko &amp; Pembayaran
        </button>
      </div>

      {/* TAB 1: PRODUK SAYA */}
      {activeTab === 'products' && (
        <div>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-lg font-extrabold text-slate-900">
              Kelola Katalog Pakan Toko
            </h2>
            <button
              type="button"
              onClick={openCreateProduct}
              disabled={store?.status === 'suspended'}
              className="inline-flex items-center gap-2 rounded-full bg-agri-600 px-5 py-2.5 font-display text-sm font-bold text-white shadow-sm transition hover:bg-agri-700 disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              Tambah Produk Pakan
            </button>
          </div>

          {products.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-white py-14 text-center text-sm text-slate-600">
              Belum ada produk di toko Anda. Tambahkan produk pakan pertama Anda!
            </div>
          ) : (
            <div className="overflow-x-auto rounded-3xl border border-slate-200/70 bg-white shadow-sm">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-100 bg-[#F7F9F6] text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">Produk</th>
                    <th className="px-4 py-3.5">Kategori</th>
                    <th className="px-4 py-3.5">Harga</th>
                    <th className="px-4 py-3.5">Berat</th>
                    <th className="px-4 py-3.5">Stok</th>
                    <th className="px-4 py-3.5">Kedaluwarsa</th>
                    <th className="px-5 py-3.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {products.map((p) => (
                    <tr key={p.id} className="hover:bg-[#F7F9F6]/60">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="h-12 w-14 shrink-0 overflow-hidden rounded-xl border border-slate-200/70 bg-[#F3F6F1]">
                            {p.image_url ? (
                              <img
                                src={assetUrl(p.image_url)}
                                alt={p.name}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center text-agri-300">
                                <Package className="h-5 w-5" />
                              </div>
                            )}
                          </div>
                          <div>
                            <p className="font-display font-bold text-slate-900">{p.name}</p>
                            <p className="text-xs text-slate-500">
                              {p.brand} {p.nutrition_info ? `• ${p.nutrition_info}` : ''}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs font-semibold text-agri-800">
                        {p.category_name}
                      </td>
                      <td className="px-4 py-3.5 font-display font-bold text-slate-900">
                        {formatRupiah(p.price)}
                      </td>
                      <td className="px-4 py-3.5 text-xs font-semibold">{Number(p.weight_kg)} kg</td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            Number(p.stock) > 5
                              ? 'bg-emerald-50 text-emerald-700'
                              : Number(p.stock) > 0
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-rose-100 text-rose-700'
                          }`}
                        >
                          {p.stock}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600">
                        {formatDate(p.expired_date)}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditProduct(p)}
                            className="rounded-full border border-slate-200 p-2 text-slate-600 transition hover:border-agri-300 hover:bg-agri-50 hover:text-agri-700"
                            title="Edit"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteProduct(p.id, p.name)}
                            className="rounded-full border border-slate-200 p-2 text-slate-600 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600"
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
          )}
        </div>
      )}

      {/* TAB 2: PESANAN MASUK */}
      {activeTab === 'orders' && (
        <div className="space-y-5">
          {orders.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-white py-14 text-center text-sm text-slate-500">
              Belum ada pesanan masuk ke toko Anda.
            </div>
          ) : (
            orders.map((order) => {
              const payBadge =
                PAYMENT_STATUS_META[order.payment_status] || PAYMENT_STATUS_META.unpaid;
              const ordBadge = ORDER_STATUS_META[order.status] || ORDER_STATUS_META.pending;

              return (
                <div
                  key={order.id}
                  className="overflow-hidden rounded-3xl border border-slate-200/70 bg-white shadow-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-[#F7F9F6] px-6 py-3.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-mono font-bold text-agri-900">{order.order_code}</span>
                      <span className="text-slate-300">•</span>
                      <span className="font-display font-bold text-slate-800">
                        {order.buyer_name}
                      </span>
                      <span className="text-slate-500">
                        ({order.buyer_phone || order.buyer_email})
                      </span>
                      <span className="text-slate-400">• {formatDate(order.created_at)}</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <span
                        className={`rounded-full border px-3 py-0.5 text-[11px] font-semibold ${payBadge.cls}`}
                      >
                        Bayar: {payBadge.label}
                      </span>
                      <span
                        className={`rounded-full border px-3 py-0.5 text-[11px] font-semibold ${ordBadge.cls}`}
                      >
                        Status: {ordBadge.label}
                      </span>
                    </div>
                  </div>

                  <div className="grid gap-5 p-6 lg:grid-cols-12">
                    <div className="space-y-3 lg:col-span-7">
                      <div className="divide-y divide-slate-100 rounded-2xl border border-slate-100 bg-[#F7F9F6]/60 px-4">
                        {order.items.map((it) => (
                          <div key={it.id} className="flex justify-between py-2.5 text-xs">
                            <div>
                              <p className="font-display font-bold text-slate-800">
                                {it.product_name || 'Produk'}
                              </p>
                              <p className="text-slate-500">
                                {it.quantity} × {formatRupiah(it.price_at_purchase)} ({it.weight_kg}{' '}
                                kg)
                              </p>
                            </div>
                            <p className="font-display font-bold text-slate-900">
                              {formatRupiah(Number(it.price_at_purchase) * Number(it.quantity))}
                            </p>
                          </div>
                        ))}
                      </div>

                      <div className="space-y-1 text-xs text-slate-600">
                        <p>
                          Pengiriman: <strong>{SHIPPING_LABELS[order.shipping_method]}</strong> •
                          Berat: <strong>{order.total_weight_kg} kg</strong> • Ongkir:{' '}
                          <strong>{formatRupiah(order.shipping_cost)}</strong>
                        </p>
                        <p>
                          Metode Bayar:{' '}
                          <strong>{PAYMENT_METHOD_LABELS[order.payment_method]}</strong> • Total:{' '}
                          <strong className="font-display text-sm text-agri-800">
                            {formatRupiah(order.total_amount)}
                          </strong>
                        </p>
                        <p>Alamat: {order.shipping_address}</p>
                      </div>
                    </div>

                    <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/70 bg-[#F7F9F6]/80 p-4 lg:col-span-5">
                      <div>
                        <p className="font-display text-xs font-bold uppercase tracking-wider text-slate-600">
                          Bukti Pembayaran &amp; Aksi Seller
                        </p>

                        {order.payment_proof_url ? (
                          <div className="mt-3 flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-2.5">
                            <img
                              src={assetUrl(order.payment_proof_url)}
                              alt="Bukti bayar"
                              className="h-16 w-16 rounded-xl border border-slate-200 object-cover"
                            />
                            <div className="flex-1">
                              <p className="font-display text-xs font-bold text-slate-800">
                                Bukti Bayar Tersedia
                              </p>
                              <button
                                type="button"
                                onClick={() => setPreviewProofUrl(assetUrl(order.payment_proof_url))}
                                className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-agri-700 hover:underline"
                              >
                                <Eye className="h-3.5 w-3.5" />
                                Perbesar Foto Bukti
                              </button>
                            </div>
                          </div>
                        ) : (
                          <p className="mt-2 text-xs text-slate-500">
                            Buyer belum mengunggah foto bukti pembayaran.
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {order.payment_status === 'waiting_verification' &&
                          order.status !== 'cancelled' && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleVerifyPayment(order.id, 'paid')}
                                className="inline-flex flex-1 items-center justify-center gap-1 rounded-full bg-agri-600 px-3 py-2 font-display text-xs font-bold text-white transition hover:bg-agri-700"
                              >
                                <CheckCircle2 className="h-4 w-4" />
                                Verifikasi Lunas
                              </button>
                              <button
                                type="button"
                                onClick={() => handleVerifyPayment(order.id, 'rejected')}
                                className="inline-flex flex-1 items-center justify-center gap-1 rounded-full bg-rose-600 px-3 py-2 font-display text-xs font-bold text-white transition hover:bg-rose-700"
                              >
                                <XCircle className="h-4 w-4" />
                                Tolak Bukti
                              </button>
                            </>
                          )}

                        {order.payment_status === 'paid' && order.status === 'pending' && (
                          <button
                            type="button"
                            onClick={() => handleUpdateOrderStatus(order.id, 'processed')}
                            className="w-full rounded-full bg-indigo-600 px-4 py-2 font-display text-xs font-bold text-white transition hover:bg-indigo-700"
                          >
                            Proses Pesanan (Siapkan Pakan)
                          </button>
                        )}

                        {order.status === 'processed' && order.shipping_method !== 'pickup' && (
                          <button
                            type="button"
                            onClick={() => handleUpdateOrderStatus(order.id, 'shipped')}
                            className="w-full rounded-full bg-cyan-600 px-4 py-2 font-display text-xs font-bold text-white transition hover:bg-cyan-700"
                          >
                            Kirim Pesanan
                          </button>
                        )}

                        {(order.status === 'shipped' ||
                          (order.status === 'processed' && order.shipping_method === 'pickup')) && (
                          <button
                            type="button"
                            onClick={() => handleUpdateOrderStatus(order.id, 'completed')}
                            className="w-full rounded-full bg-agri-600 px-4 py-2 font-display text-xs font-bold text-white transition hover:bg-agri-700"
                          >
                            Tandai Pesanan Selesai
                          </button>
                        )}

                        {order.status === 'pending' && (
                          <button
                            type="button"
                            onClick={() => {
                              if (window.confirm('Batalkan pesanan ini dan kembalikan stok?')) {
                                handleUpdateOrderStatus(order.id, 'cancelled');
                              }
                            }}
                            className="w-full rounded-full border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-50"
                          >
                            Batalkan Pesanan
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB 3: PENGATURAN TOKO & PEMBAYARAN (Kota khusus dropdown Makale / Rantepao) */}
      {activeTab === 'settings' && (
        <form onSubmit={handleSaveStore} className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-5 rounded-3xl border border-slate-200/70 bg-white p-7 shadow-sm lg:col-span-7">
            <h2 className="flex items-center gap-2 font-display text-base font-extrabold text-slate-900">
              <Store className="h-5 w-5 text-agri-600" />
              Profil Toko &amp; Kontak WhatsApp
            </h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Nama Toko *
                </label>
                <input
                  type="text"
                  required
                  value={storeForm.store_name}
                  onChange={(e) => setStoreForm((p) => ({ ...p, store_name: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 bg-[#F7F9F6] px-3.5 py-2.5 text-sm focus:border-agri-500 focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Kota Wilayah Layanan *
                </label>
                <select
                  required
                  value={storeForm.city}
                  onChange={(e) => setStoreForm((p) => ({ ...p, city: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 bg-[#F7F9F6] px-3.5 py-2.5 text-sm font-medium text-slate-800 focus:border-agri-500 focus:bg-white focus:outline-none"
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
                Nomor WhatsApp Toko (untuk tombol Chat WA)
              </label>
              <input
                type="text"
                value={storeForm.whatsapp_number}
                onChange={(e) => setStoreForm((p) => ({ ...p, whatsapp_number: e.target.value }))}
                placeholder="6281234567890"
                className="w-full rounded-xl border border-slate-200 bg-[#F7F9F6] px-3.5 py-2.5 text-sm focus:border-agri-500 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Deskripsi Toko
              </label>
              <textarea
                rows={3}
                value={storeForm.description}
                onChange={(e) => setStoreForm((p) => ({ ...p, description: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 bg-[#F7F9F6] px-3.5 py-2.5 text-sm focus:border-agri-500 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="border-t border-slate-100 pt-5">
              <h3 className="flex items-center gap-2 font-display text-base font-extrabold text-slate-900">
                <CreditCard className="h-5 w-5 text-earth-600" />
                Rekening Bank Statis Toko
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                Ditampilkan kepada Buyer saat memilih metode Transfer Bank Statis untuk toko Anda.
              </p>

              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Nama Bank
                  </label>
                  <input
                    type="text"
                    value={storeForm.bank_name}
                    onChange={(e) => setStoreForm((p) => ({ ...p, bank_name: e.target.value }))}
                    placeholder="BCA / BRI / Mandiri"
                    className="w-full rounded-xl border border-slate-200 bg-[#F7F9F6] px-3.5 py-2.5 text-sm focus:border-agri-500 focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    No. Rekening
                  </label>
                  <input
                    type="text"
                    value={storeForm.bank_account_number}
                    onChange={(e) =>
                      setStoreForm((p) => ({ ...p, bank_account_number: e.target.value }))
                    }
                    placeholder="1234567890"
                    className="w-full rounded-xl border border-slate-200 bg-[#F7F9F6] px-3.5 py-2.5 text-sm focus:border-agri-500 focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Atas Nama
                  </label>
                  <input
                    type="text"
                    value={storeForm.bank_account_holder}
                    onChange={(e) =>
                      setStoreForm((p) => ({ ...p, bank_account_holder: e.target.value }))
                    }
                    placeholder="CV Agro Pakan Jaya"
                    className="w-full rounded-xl border border-slate-200 bg-[#F7F9F6] px-3.5 py-2.5 text-sm focus:border-agri-500 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-3xl border border-slate-200/70 bg-white p-7 shadow-sm lg:col-span-5">
            <div>
              <h2 className="flex items-center gap-2 font-display text-base font-extrabold text-slate-900">
                <QrCode className="h-5 w-5 text-agri-600" />
                Gambar QRIS Statis Toko
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Unggah gambar QRIS merchant toko Anda (JPG, PNG, WEBP • maks 2 MB).
              </p>

              <div className="mt-5 flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 bg-[#F7F9F6] p-6">
                {qrisPreview ? (
                  <img
                    src={qrisPreview}
                    alt="Preview QRIS Toko"
                    className="h-52 w-52 rounded-2xl border border-slate-200 bg-white object-contain p-2 shadow-sm"
                  />
                ) : (
                  <div className="py-8 text-center text-slate-400">
                    <QrCode className="mx-auto h-12 w-12" />
                    <p className="mt-2 text-xs font-semibold">Belum ada gambar QRIS</p>
                  </div>
                )}

                <label className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-full border border-agri-300 bg-white px-5 py-2 text-xs font-semibold text-agri-700 transition hover:bg-agri-50">
                  <Upload className="h-4 w-4" />
                  {qrisPreview ? 'Ganti Gambar QRIS' : 'Pilih Gambar QRIS'}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      if (f.size > 2 * 1024 * 1024) {
                        showMsg('error', 'Ukuran gambar QRIS maksimal 2 MB.');
                        return;
                      }
                      setQrisFile(f);
                      setQrisPreview(URL.createObjectURL(f));
                    }}
                  />
                </label>
                {qrisFile && (
                  <p className="mt-2 text-[11px] font-semibold text-agri-700">
                    File dipilih: {qrisFile.name}
                  </p>
                )}
              </div>
            </div>

            <button
              type="submit"
              disabled={savingStore}
              className="mt-6 w-full rounded-full bg-agri-600 py-3 font-display text-sm font-bold text-white shadow-sm transition hover:bg-agri-700 disabled:opacity-50"
            >
              {savingStore ? 'Menyimpan...' : 'Simpan Pengaturan Toko & Pembayaran'}
            </button>
          </div>
        </form>
      )}

      {/* PRODUCT CREATE / EDIT MODAL */}
      {productModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-7 shadow-xl scrollbar-thin">
            <div className="mb-5 flex items-center justify-between border-b border-slate-100 pb-3.5">
              <h3 className="font-display text-lg font-extrabold text-slate-900">
                {editingProduct ? 'Edit Produk Pakan' : 'Tambah Produk Pakan Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setProductModalOpen(false)}
                className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Nama Pakan *
                  </label>
                  <input
                    type="text"
                    required
                    value={productForm.name}
                    onChange={(e) => setProductForm((p) => ({ ...p, name: e.target.value }))}
                    placeholder="BR-2 Finisher Ayam Broiler 50kg"
                    className="w-full rounded-xl border border-slate-200 bg-[#F7F9F6] px-3.5 py-2.5 text-sm focus:border-agri-500 focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Merek *
                  </label>
                  <input
                    type="text"
                    required
                    value={productForm.brand}
                    onChange={(e) => setProductForm((p) => ({ ...p, brand: e.target.value }))}
                    placeholder="Charoen Pokphand / Japfa"
                    className="w-full rounded-xl border border-slate-200 bg-[#F7F9F6] px-3.5 py-2.5 text-sm focus:border-agri-500 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Kategori *
                  </label>
                  <select
                    required
                    value={productForm.category_id}
                    onChange={(e) => setProductForm((p) => ({ ...p, category_id: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 bg-[#F7F9F6] px-3.5 py-2.5 text-sm focus:border-agri-500 focus:bg-white focus:outline-none"
                  >
                    <option value="">-- Pilih Kategori --</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Tanggal Kedaluwarsa
                  </label>
                  <input
                    type="date"
                    value={productForm.expired_date}
                    onChange={(e) =>
                      setProductForm((p) => ({ ...p, expired_date: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-[#F7F9F6] px-3.5 py-2.5 text-sm focus:border-agri-500 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Harga (Rp) *
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={productForm.price}
                    onChange={(e) => setProductForm((p) => ({ ...p, price: e.target.value }))}
                    placeholder="350000"
                    className="w-full rounded-xl border border-slate-200 bg-[#F7F9F6] px-3.5 py-2.5 text-sm focus:border-agri-500 focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Berat Kemasan (kg) *
                  </label>
                  <input
                    type="number"
                    required
                    step="0.01"
                    min="0.01"
                    value={productForm.weight_kg}
                    onChange={(e) => setProductForm((p) => ({ ...p, weight_kg: e.target.value }))}
                    placeholder="50"
                    className="w-full rounded-xl border border-slate-200 bg-[#F7F9F6] px-3.5 py-2.5 text-sm focus:border-agri-500 focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Stok *
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={productForm.stock}
                    onChange={(e) => setProductForm((p) => ({ ...p, stock: e.target.value }))}
                    placeholder="25"
                    className="w-full rounded-xl border border-slate-200 bg-[#F7F9F6] px-3.5 py-2.5 text-sm focus:border-agri-500 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Info Nutrisi Singkat
                </label>
                <input
                  type="text"
                  value={productForm.nutrition_info}
                  onChange={(e) =>
                    setProductForm((p) => ({ ...p, nutrition_info: e.target.value }))
                  }
                  placeholder="Protein Kasar 21%, Lemak 5%, Kalsium 1.2%"
                  className="w-full rounded-xl border border-slate-200 bg-[#F7F9F6] px-3.5 py-2.5 text-sm focus:border-agri-500 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Deskripsi
                </label>
                <textarea
                  rows={3}
                  value={productForm.description}
                  onChange={(e) => setProductForm((p) => ({ ...p, description: e.target.value }))}
                  placeholder="Jelaskan kegunaan pakan, umur ternak yang cocok, cara penyimpanan..."
                  className="w-full rounded-xl border border-slate-200 bg-[#F7F9F6] px-3.5 py-2.5 text-sm focus:border-agri-500 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Foto Produk (JPG/PNG/WEBP, maks 2 MB)
                </label>
                <div className="flex items-center gap-4">
                  {productImagePreview && (
                    <img
                      src={productImagePreview}
                      alt="Preview"
                      className="h-16 w-20 rounded-xl border border-slate-200 object-cover"
                    />
                  )}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      if (f.size > 2 * 1024 * 1024) {
                        showMsg('error', 'Ukuran foto produk maksimal 2 MB.');
                        return;
                      }
                      setProductImageFile(f);
                      setProductImagePreview(URL.createObjectURL(f));
                    }}
                    className="block w-full rounded-xl border border-slate-200 bg-[#F7F9F6] p-2 text-xs file:mr-3 file:rounded-full file:border-0 file:bg-agri-600 file:px-3.5 file:py-1.5 file:text-xs file:font-semibold file:text-white"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2.5 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setProductModalOpen(false)}
                  className="rounded-full border border-slate-200 px-5 py-2 text-sm font-semibold text-slate-600"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingProduct}
                  className="rounded-full bg-agri-600 px-6 py-2 font-display text-sm font-bold text-white transition hover:bg-agri-700 disabled:opacity-50"
                >
                  {savingProduct
                    ? 'Menyimpan...'
                    : editingProduct
                      ? 'Simpan Perubahan'
                      : 'Simpan Produk'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PAYMENT PROOF LIGHTBOX */}
      {previewProofUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/75 p-4"
          onClick={() => setPreviewProofUrl('')}
        >
          <div
            className="relative max-w-xl rounded-3xl bg-white p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setPreviewProofUrl('')}
              className="absolute right-4 top-4 rounded-full bg-slate-100 p-1.5 text-slate-700 hover:bg-slate-200"
            >
              <X className="h-5 w-5" />
            </button>
            <p className="mb-3 font-display text-sm font-extrabold text-slate-900">
              Foto Bukti Pembayaran Buyer
            </p>
            <img
              src={previewProofUrl}
              alt="Bukti Pembayaran"
              className="max-h-[75vh] w-full rounded-2xl object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}
