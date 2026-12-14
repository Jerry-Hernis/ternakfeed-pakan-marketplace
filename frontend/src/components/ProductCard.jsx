import { Link } from 'react-router-dom';
import { BadgeCheck, MapPin, Scale, Star, Package, ArrowUpRight } from 'lucide-react';
import { assetUrl, formatRupiah } from '../api/client';

export default function ProductCard({ product }) {
  const avgRating = Number(product.avg_rating || 0);
  const reviewCount = Number(product.review_count || 0);
  const outOfStock = Number(product.stock) <= 0;

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-agri-200 hover:shadow-md">
      {/* Image */}
      <Link
        to={`/products/${product.id}`}
        className="relative block aspect-[4/3] overflow-hidden bg-[#F3F6F1]"
      >
        {product.image_url ? (
          <img
            src={assetUrl(product.image_url)}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-agri-300">
            <Package className="h-12 w-12" />
          </div>
        )}

        {/* Top-left minimalist category pill */}
        {product.category_name && (
          <span className="absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1 font-display text-[11px] font-semibold text-agri-800 shadow-sm backdrop-blur">
            {product.category_name}
          </span>
        )}

        {/* Bottom-right weight pill */}
        <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-full bg-slate-900/75 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur">
          <Scale className="h-3 w-3 text-earth-300" />
          {Number(product.weight_kg)} kg
        </span>

        {outOfStock && (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-900/55">
            <span className="rounded-full bg-rose-600 px-3.5 py-1 font-display text-xs font-bold uppercase tracking-wide text-white">
              Stok Habis
            </span>
          </div>
        )}
      </Link>

      {/* Body */}
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-[11px] font-semibold uppercase tracking-wider text-earth-600">
            {product.brand}
          </span>
          <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-slate-700">
            <Star
              className={`h-3.5 w-3.5 ${
                avgRating > 0 ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
              }`}
            />
            <span>{avgRating > 0 ? avgRating.toFixed(1) : 'Baru'}</span>
            {reviewCount > 0 && <span className="text-slate-400">({reviewCount})</span>}
          </span>
        </div>

        <Link
          to={`/products/${product.id}`}
          className="mt-1.5 line-clamp-2 font-display text-[15px] font-bold leading-snug text-slate-900 transition group-hover:text-agri-700"
        >
          {product.name}
        </Link>

        {product.nutrition_info && (
          <p className="mt-2 truncate rounded-lg bg-[#F7F9F6] px-2.5 py-1.5 text-[11px] font-medium text-agri-800">
            {product.nutrition_info}
          </p>
        )}

        <div className="mt-4 flex items-baseline justify-between gap-2">
          <p className="font-display text-lg font-extrabold text-agri-700">
            {formatRupiah(product.price)}
          </p>
          <span className="text-xs font-medium text-slate-500">Stok {product.stock}</span>
        </div>

        {/* Store Footer */}
        <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3.5">
          <Link
            to={`/stores/${product.store_id}`}
            className="min-w-0 flex-1 space-y-0.5 hover:text-agri-700"
          >
            <div className="flex items-center gap-1.5">
              <span className="truncate text-xs font-semibold text-slate-800">
                {product.store_name}
              </span>
              {Boolean(product.is_verified) && (
                <span
                  className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-agri-50 px-2 py-0.5 text-[10px] font-semibold text-agri-700"
                  title="Toko Terverifikasi"
                >
                  <BadgeCheck className="h-3 w-3 text-agri-600" />
                  Terverifikasi
                </span>
              )}
            </div>
            <div className="flex items-center gap-1 text-[11px] text-slate-500">
              <MapPin className="h-3 w-3 text-earth-500" />
              <span>{product.city}</span>
            </div>
          </Link>

          <Link
            to={`/products/${product.id}`}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-slate-200 text-slate-500 transition group-hover:border-agri-600 group-hover:bg-agri-600 group-hover:text-white"
            aria-label={`Lihat ${product.name}`}
          >
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </article>
  );
}
