import { useState } from 'react';
import { MessageCircle, Minus, Package, Plus, ShoppingBag, X } from 'lucide-react';
import { Product, StoreProfile } from '../types';
import { formatRupiah, getStockStatus } from '../utils/format';

interface ProductDetailModalProps {
  product: Product;
  reservedQty: number;
  storeProfile: StoreProfile;
  onAddToCart: (product: Product, qty: number, note: string) => void;
  onClose: () => void;
}

export function ProductDetailModal({
  product,
  reservedQty,
  storeProfile,
  onAddToCart,
  onClose,
}: ProductDetailModalProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const available = Math.max(0, product.stock - reservedQty);
  const status = getStockStatus({ stock: available, minStock: product.minStock });
  const isOut = status === 'Habis';
  const [qty, setQty] = useState(1);
  const [note, setNote] = useState('');

  const isWholesale = !!(
    product.wholesaleMinQty &&
    product.wholesaleUnitPrice &&
    qty >= product.wholesaleMinQty &&
    product.wholesaleUnitPrice < product.price
  );
  const unitPrice = isWholesale ? product.wholesaleUnitPrice! : product.price;
  const total = unitPrice * qty;

  const waMessage = encodeURIComponent(
    `Halo ${storeProfile.name}, saya mau tanya/pesan:\n• ${product.name} (${product.sku})\n• Jumlah: ${qty} ${product.unit}\n• Perkiraan: ${formatRupiah(total)}${note.trim() ? `\n• Catatan: ${note.trim()}` : ''}`,
  );
  const waNumber = storeProfile.whatsapp.replace(/\D/g, '');
  const waUrl = `https://wa.me/${waNumber}?text=${waMessage}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdp-title"
    >
      <div className="max-h-[92vh] w-full max-w-3xl overflow-auto rounded-xl border border-[#E2E6EC] bg-white shadow-xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#E2E6EC] bg-white px-5 py-3.5">
          <p className="text-xs text-[#64748B]">
            {product.group} · {product.category} · <span className="font-mono">{product.sku}</span>
          </p>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-[#64748B] hover:bg-[#F1F4F7] hover:text-[#111827] cursor-pointer"
            aria-label="Tutup detail produk"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-6 p-6 md:grid-cols-2">
          {/* Left: Product Visual */}
          <div className="aspect-[4/3] overflow-hidden rounded-xl bg-[#F1F3F5] md:aspect-square">
            {product.imageUrl && !imgFailed ? (
              <img
                src={product.imageUrl}
                alt={product.name}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#F1F5F9] to-[#E2E8F0] text-[#64748B]">
                <Package className="h-12 w-12 text-[#0F766E]/70" />
                <span className="text-xs font-medium">{product.category}</span>
              </div>
            )}
          </div>

          {/* Right: Contiguous Purchase Module */}
          <div className="flex flex-col justify-between gap-5">
            <div>
              <p className="text-xs font-medium text-[#0F766E]">{product.brand || 'Pilihan Warung'}</p>
              <h2 id="pdp-title" className="mt-1 text-xl font-bold leading-snug text-[#111827]">
                {product.name}
              </h2>

              <div className="mt-3 flex items-baseline gap-2 tabular-nums">
                <span className="font-mono text-2xl font-bold text-[#111827]">
                  {formatRupiah(unitPrice)}
                </span>
                <span className="text-xs text-[#64748B]">/ {product.unit}</span>
                {isWholesale && (
                  <span className="font-mono text-xs text-[#94A3B8] line-through">
                    {formatRupiah(product.price)}
                  </span>
                )}
              </div>

              {product.wholesaleMinQty && product.wholesaleUnitPrice && (
                <p className="mt-1.5 text-xs font-medium text-[#15803D] tabular-nums">
                  Harga grosir {formatRupiah(product.wholesaleUnitPrice)}/{product.unit} untuk pembelian ≥ {product.wholesaleMinQty} {product.unit}
                  {isWholesale ? ' (aktif!)' : ''}
                </p>
              )}

              <p
                className={`mt-2.5 text-xs font-semibold tabular-nums ${
                  status === 'Habis'
                    ? 'text-[#B91C1C]'
                    : status === 'Menipis'
                      ? 'text-[#B45309]'
                      : 'text-[#15803D]'
                }`}
              >
                {status} — tersisa {available} {product.unit} siap beli
                {reservedQty > 0 ? ` (${reservedQty} sudah di keranjang)` : ''}
              </p>

              <p className="mt-4 text-sm leading-relaxed text-[#475569]">{product.description}</p>

              {product.specs && (
                <div className="mt-4 border-t border-[#ECEFF3] pt-3">
                  <h3 className="text-xs font-semibold text-[#334155]">Spesifikasi</h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#526071]">{product.specs}</p>
                </div>
              )}
            </div>

            <div className="space-y-3 border-t border-[#ECEFF3] pt-4">
              {!isOut && (
                <>
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-xs font-semibold text-[#334155]">Jumlah ({product.unit})</span>
                    <div className="inline-flex items-center rounded-lg border border-[#CBD5E1]">
                      <button
                        type="button"
                        onClick={() => setQty((q) => Math.max(1, q - 1))}
                        className="flex h-9 w-9 items-center justify-center text-[#334155] hover:bg-[#F1F4F7] cursor-pointer"
                        aria-label="Kurangi jumlah"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="min-w-[38px] text-center font-mono text-sm font-semibold tabular-nums">
                        {qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => setQty((q) => Math.min(available, q + 1))}
                        className="flex h-9 w-9 items-center justify-center text-[#334155] hover:bg-[#F1F4F7] cursor-pointer"
                        aria-label="Tambah jumlah"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div>
                    <input
                      type="text"
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="Catatan opsional (mis. warna tinta biru / potong 3 meter)"
                      className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs focus:border-[#0F766E] focus:outline-none"
                    />
                  </div>
                </>
              )}

              <div className="flex flex-col gap-2 sm:flex-row">
                <button
                  type="button"
                  disabled={isOut}
                  onClick={() => {
                    onAddToCart(product, qty, note.trim());
                    onClose();
                  }}
                  className={`inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                    isOut
                      ? 'cursor-not-allowed bg-[#E2E8F0] text-[#94A3B8]'
                      : 'cursor-pointer bg-[#0F766E] text-white hover:bg-[#115E59]'
                  }`}
                >
                  <ShoppingBag className="h-4 w-4" />
                  {isOut ? 'Stok Habis' : `Tambah · ${formatRupiah(total)}`}
                </button>
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-4 py-2 text-xs font-semibold text-[#111827] hover:bg-[#F8FAFC] whitespace-nowrap"
                >
                  <MessageCircle className="h-4 w-4 text-[#15803D]" />
                  Tanya WA
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
