import { useState } from 'react';
import { Package, Plus } from 'lucide-react';
import { Product } from '../types';
import { formatRupiah, getStockStatus } from '../utils/format';

interface ProductCardProps {
  product: Product;
  reservedQty?: number;
  onOpenDetail: (product: Product) => void;
  onAddToCart: (product: Product) => void;
}

export function ProductCard({
  product,
  reservedQty = 0,
  onOpenDetail,
  onAddToCart,
}: ProductCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const available = Math.max(0, product.stock - reservedQty);
  const status = getStockStatus({ stock: available, minStock: product.minStock });
  const isOut = status === 'Habis';

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-[#E2E6EC] bg-white transition-transform duration-200 hover:-translate-y-0.5 hover:border-[#CBD5E1]">
      {/* Uniform 4:3 Image Frame */}
      <button
        type="button"
        onClick={() => onOpenDetail(product)}
        className="relative aspect-[4/3] w-full overflow-hidden bg-[#F1F3F5] text-left cursor-pointer"
        aria-label={`Lihat detail ${product.name}`}
      >
        {product.imageUrl && !imgFailed ? (
          <img
            src={product.imageUrl}
            alt={product.name}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#F1F5F9] to-[#E2E8F0] p-4 text-[#64748B]">
            <Package className="h-9 w-9 text-[#0F766E]/70" />
            <span className="text-center text-xs font-medium text-[#475569] line-clamp-2">
              {product.category}
            </span>
          </div>
        )}
      </button>

      {/* Clean Card Content */}
      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <p className="text-[11.5px] font-medium text-[#64748B]">
            {product.group} · {product.category}
          </p>
          <button
            type="button"
            onClick={() => onOpenDetail(product)}
            className="mt-1 block text-left cursor-pointer"
          >
            <h3 className="text-[15px] font-semibold leading-snug text-[#111827] transition-colors group-hover:text-[#0F766E] line-clamp-2">
              {product.name}
            </h3>
          </button>
          <p className="mt-1.5 font-mono text-[15px] font-bold text-[#111827] tabular-nums">
            {formatRupiah(product.price)}
            <span className="font-sans text-xs font-normal text-[#64748B]">
              {' '}
              / {product.unit}
            </span>
          </p>
          {product.wholesaleMinQty && product.wholesaleUnitPrice && (
            <p className="mt-0.5 text-[11px] text-[#15803D] tabular-nums">
              Grosir ≥{product.wholesaleMinQty} {product.unit}: {formatRupiah(product.wholesaleUnitPrice)}
            </p>
          )}
        </div>

        <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#ECEFF3] pt-3">
          <span
            className={`text-xs tabular-nums ${
              status === 'Habis'
                ? 'font-semibold text-[#B91C1C]'
                : status === 'Menipis'
                  ? 'font-semibold text-[#B45309]'
                  : 'text-[#526071]'
            }`}
          >
            {status} · {available} {product.unit}
          </span>

          <button
            type="button"
            disabled={isOut}
            onClick={() => onAddToCart(product)}
            className={`inline-flex min-h-[34px] items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              isOut
                ? 'cursor-not-allowed bg-[#F1F4F7] text-[#94A3B8]'
                : 'cursor-pointer bg-[#0F766E] text-white hover:bg-[#115E59]'
            }`}
          >
            <Plus className="h-3.5 w-3.5" />
            {isOut ? 'Habis' : 'Keranjang'}
          </button>
        </div>
      </div>
    </article>
  );
}
