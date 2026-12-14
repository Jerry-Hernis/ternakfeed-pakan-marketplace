import { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  Search,
  MapPin,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Sprout,
  ChevronRight as BreadcrumbChevron,
} from 'lucide-react';
import api, { ALLOWED_CITIES } from '../api/client';
import ProductCard from '../components/ProductCard';

export default function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 8, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);

  const search = searchParams.get('search') || '';
  const category = searchParams.get('category') || '';
  const rawCity = searchParams.get('city') || '';
  const city = ALLOWED_CITIES.includes(rawCity) ? rawCity : '';
  const sort = searchParams.get('sort') || 'newest';
  const page = Number(searchParams.get('page') || 1);

  const [localSearch, setLocalSearch] = useState(search);

  useEffect(() => {
    setLocalSearch(search);
  }, [search]);

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const { data } = await api.get('/categories');
        setCategories(data.categories || []);
      } catch (err) {
        console.error('Failed to load categories:', err);
      }
    };
    fetchCategories();
  }, []);

  useEffect(() => {
    const fetchProducts = async () => {
      setLoading(true);
      try {
        const { data } = await api.get('/products', {
          params: {
            search: search || undefined,
            category: category || undefined,
            city: city || undefined,
            sort,
            page,
            limit: 8,
          },
        });
        setProducts(data.products || []);
        setPagination(data.pagination || { page: 1, limit: 8, total: 0, totalPages: 1 });
      } catch (err) {
        console.error('Failed to load products:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchProducts();
  }, [search, category, city, sort, page]);

  const updateFilter = (updates) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([k, v]) => {
      if (v === '' || v === null || v === undefined) next.delete(k);
      else next.set(k, String(v));
    });
    if (!('page' in updates)) {
      next.set('page', '1');
    }
    setSearchParams(next);
  };

  const resetFilters = () => {
    setLocalSearch('');
    setSearchParams({});
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    updateFilter({ search: localSearch.trim() });
  };

  const hasActiveFilters = Boolean(search || category || city || sort !== 'newest');

  return (
    <div className="bg-[#F7F9F6] pb-20">
      {/* Clean Editorial Catalog Header */}
      <section className="border-b border-slate-200/70 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:py-12">
          <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
            <Link to="/" className="hover:text-agri-700">
              Home
            </Link>
            <BreadcrumbChevron className="h-3.5 w-3.5 text-slate-400" />
            <span className="font-semibold text-agri-700">Katalog Produk</span>
          </div>

          <div className="mt-4 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-agri-700">
                <Sprout className="h-3.5 w-3.5 text-agri-600" />
                Katalog Pakan Ternak
              </span>
              <h1 className="mt-2 font-display text-3xl font-extrabold text-slate-900 sm:text-4xl">
                Temukan Pakan Ternak Terbaik
              </h1>
              <p className="mt-2 max-w-xl text-sm text-slate-600">
                Saring berdasarkan kategori ternak, lokasi toko khusus wilayah{' '}
                <strong>Makale</strong> &amp; <strong>Rantepao</strong>, serta urutan harga.
              </p>
            </div>

            {/* Prominent Search Bar */}
            <form onSubmit={handleSearchSubmit} className="w-full lg:max-w-md">
              <div className="relative flex items-center">
                <Search className="pointer-events-none absolute left-4 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={localSearch}
                  onChange={(e) => setLocalSearch(e.target.value)}
                  placeholder="Cari nama pakan, merek, nutrisi, atau toko..."
                  className="w-full rounded-full border border-slate-200 bg-[#F7F9F6] py-3 pl-11 pr-28 text-sm text-slate-800 placeholder:text-slate-400 focus:border-agri-500 focus:bg-white focus:outline-none"
                />
                <button
                  type="submit"
                  className="absolute right-1.5 rounded-full bg-agri-600 px-5 py-2 font-display text-xs font-bold text-white transition hover:bg-agri-700"
                >
                  Cari
                </button>
              </div>
            </form>
          </div>

          {/* Category Filter Chips */}
          <div className="mt-7 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => updateFilter({ category: '' })}
              className={`rounded-full px-4 py-2 font-display text-xs font-semibold transition ${
                !category
                  ? 'bg-agri-700 text-white shadow-sm'
                  : 'border border-slate-200/80 bg-white text-slate-600 hover:border-agri-300 hover:text-agri-800'
              }`}
            >
              Semua Kategori
            </button>
            {categories.map((cat) => {
              const active = category === cat.slug || category === String(cat.id);
              return (
                <button
                  type="button"
                  key={cat.id}
                  onClick={() => updateFilter({ category: cat.slug })}
                  className={`rounded-full px-4 py-2 font-display text-xs font-semibold transition ${
                    active
                      ? 'bg-agri-700 text-white shadow-sm'
                      : 'border border-slate-200/80 bg-white text-slate-600 hover:border-agri-300 hover:text-agri-800'
                  }`}
                >
                  {cat.name}{' '}
                  <span className={active ? 'text-agri-200' : 'text-slate-400'}>
                    ({cat.product_count})
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Main Catalog Area */}
      <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6">
        {/* City Filter (Strictly Semua Kota, Makale, Rantepao) & Sort Bar */}
        <div className="mb-8 flex flex-col gap-3 rounded-2xl border border-slate-200/70 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-earth-600" />
              <label htmlFor="city-filter" className="text-xs font-semibold text-slate-600">
                Kota Toko:
              </label>
              <select
                id="city-filter"
                value={city}
                onChange={(e) => updateFilter({ city: e.target.value })}
                className="rounded-full border border-slate-200 bg-[#F7F9F6] px-4 py-2 text-xs font-semibold text-slate-800 focus:border-agri-500 focus:bg-white focus:outline-none"
              >
                <option value="">Semua Kota</option>
                {ALLOWED_CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Filter
              </button>
            )}
          </div>

          <div className="flex items-center justify-between gap-4 sm:justify-end">
            <span className="text-xs text-slate-500">
              Menampilkan <strong className="font-semibold text-slate-900">{pagination.total}</strong>{' '}
              produk
            </span>
            <div className="flex items-center gap-2">
              <ArrowUpDown className="h-4 w-4 text-slate-400" />
              <select
                aria-label="Urutkan produk"
                value={sort}
                onChange={(e) => updateFilter({ sort: e.target.value })}
                className="rounded-full border border-slate-200 bg-[#F7F9F6] px-4 py-2 text-xs font-semibold text-slate-800 focus:border-agri-500 focus:bg-white focus:outline-none"
              >
                <option value="newest">Terbaru</option>
                <option value="price_asc">Harga Terendah</option>
                <option value="price_desc">Harga Tertinggi</option>
              </select>
            </div>
          </div>
        </div>

        {/* Product Grid */}
        {loading ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-80 animate-pulse rounded-2xl border border-slate-200/70 bg-white"
              />
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
            <p className="font-display text-lg font-bold text-slate-900">
              Produk pakan tidak ditemukan
            </p>
            <p className="mt-1.5 text-sm text-slate-500">
              Coba ubah kata kunci pencarian, kategori ternak, atau pilih kota Makale / Rantepao.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-5 rounded-full bg-agri-600 px-6 py-2.5 font-display text-sm font-semibold text-white transition hover:bg-agri-700"
            >
              Tampilkan Semua Produk
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>

            {pagination.totalPages > 1 && (
              <div className="mt-10 flex items-center justify-center gap-2">
                <button
                  type="button"
                  disabled={pagination.page <= 1}
                  onClick={() => updateFilter({ page: pagination.page - 1 })}
                  className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-agri-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Sebelumnya
                </button>

                {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map((p) => (
                  <button
                    type="button"
                    key={p}
                    onClick={() => updateFilter({ page: p })}
                    className={`h-9 w-9 rounded-full font-display text-xs font-bold transition ${
                      p === pagination.page
                        ? 'bg-agri-700 text-white shadow-sm'
                        : 'border border-slate-200 bg-white text-slate-700 hover:bg-agri-50'
                    }`}
                  >
                    {p}
                  </button>
                ))}

                <button
                  type="button"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => updateFilter({ page: pagination.page + 1 })}
                  className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-agri-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Berikutnya
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
