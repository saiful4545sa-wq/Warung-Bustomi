import { useState } from 'react';
import { MessageCircle, Minus, Plus, Trash2, X } from 'lucide-react';
import {
  CartItem,
  PaymentMethod,
  Product,
  StoreProfile,
} from '../types';
import { computeCart, formatRupiah } from '../utils/format';

interface CartDrawerProps {
  cart: CartItem[];
  products: Product[];
  storeProfile: StoreProfile;
  onUpdateQty: (productId: string, delta: number) => void;
  onRemoveItem: (productId: string) => void;
  onClearCart: () => void;
  onPlaceOrder: (payload: {
    customerName: string;
    customerPhone: string;
    addressNote: string;
    paymentMethod: PaymentMethod;
  }) => void;
  onClose: () => void;
}

const METHODS: PaymentMethod[] = ['Tunai', 'QRIS', 'Transfer Bank', 'WhatsApp COD'];

export function CartDrawer({
  cart,
  products,
  storeProfile,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onPlaceOrder,
  onClose,
}: CartDrawerProps) {
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [addressNote, setAddressNote] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Tunai');
  const [error, setError] = useState<string | null>(null);

  const summary = computeCart(cart, products);

  const buildWaText = () => {
    const lines = [
      `Halo ${storeProfile.name}, saya ingin memesan:`,
      '----------------------------',
      ...summary.items.map(
        (it) =>
          `• ${it.product.name} (${it.qty} ${it.product.unit}) — ${formatRupiah(it.lineTotal)}${
            it.note ? ` [${it.note}]` : ''
          }`,
      ),
      '----------------------------',
      summary.totalSavings > 0 ? `Hemat Grosir: -${formatRupiah(summary.totalSavings)}` : null,
      `Total: ${formatRupiah(summary.total)}`,
      `Metode: ${paymentMethod}`,
      customerName.trim() ? `Nama: ${customerName.trim()}` : null,
      customerPhone.trim() ? `HP: ${customerPhone.trim()}` : null,
      addressNote.trim() ? `Alamat/Catatan: ${addressNote.trim()}` : null,
    ];
    return lines.filter(Boolean).join('\n');
  };

  const handleSaveOrder = () => {
    if (summary.items.length === 0) {
      setError('Keranjang masih kosong.');
      return;
    }
    if (!customerName.trim()) {
      setError('Isi nama pembeli terlebih dahulu.');
      return;
    }
    setError(null);
    onPlaceOrder({
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      addressNote: addressNote.trim(),
      paymentMethod,
    });
  };

  const waHref = `https://wa.me/${storeProfile.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(
    buildWaText(),
  )}`;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/45" role="dialog" aria-modal="true">
      <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E2E6EC] px-5 py-4">
          <h2 className="text-base font-semibold text-[#111827] tabular-nums">
            Keranjang Belanja ({summary.totalQty})
          </h2>
          <div className="flex items-center gap-3">
            {summary.items.length > 0 && (
              <button
                type="button"
                onClick={onClearCart}
                className="text-xs font-medium text-[#B91C1C] hover:underline cursor-pointer"
              >
                Kosongkan
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-md p-1 text-[#64748B] hover:bg-[#F1F4F7] hover:text-[#111827] cursor-pointer"
              aria-label="Tutup keranjang"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-auto px-5">
          {summary.items.length === 0 ? (
            <div className="py-16 text-center text-sm text-[#64748B]">
              Belum ada barang di keranjang. Pilih barang dari katalog untuk mulai berbelanja.
            </div>
          ) : (
            <div className="divide-y divide-[#ECEFF3]">
              {summary.items.map((it) => (
                <div key={it.product.id} className="py-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#111827]">
                        {it.product.name}
                      </p>
                      <p className="mt-0.5 font-mono text-xs text-[#526071] tabular-nums">
                        {formatRupiah(it.effectiveUnitPrice)} / {it.product.unit}
                        {it.isWholesaleActive && (
                          <span className="ml-1.5 font-sans font-medium text-[#15803D]">
                            (Grosir aktif)
                          </span>
                        )}
                      </p>
                      {it.note && (
                        <p className="mt-0.5 text-[11px] italic text-[#64748B]">
                          Catatan: {it.note}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveItem(it.product.id)}
                      className="text-[#94A3B8] hover:text-[#B91C1C] cursor-pointer"
                      aria-label={`Hapus ${it.product.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="mt-3 flex items-center justify-between">
                    <div className="inline-flex items-center rounded-md border border-[#CBD5E1]">
                      <button
                        type="button"
                        onClick={() => onUpdateQty(it.product.id, -1)}
                        className="flex h-7 w-7 items-center justify-center text-[#334155] hover:bg-[#F1F4F7] cursor-pointer"
                        aria-label="Kurangi"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="min-w-[30px] text-center font-mono text-xs font-semibold tabular-nums">
                        {it.qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => onUpdateQty(it.product.id, 1)}
                        className="flex h-7 w-7 items-center justify-center text-[#334155] hover:bg-[#F1F4F7] cursor-pointer"
                        aria-label="Tambah"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                    <span className="font-mono text-xs font-semibold text-[#111827] tabular-nums">
                      {formatRupiah(it.lineTotal)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Checkout Form */}
          {summary.items.length > 0 && (
            <div className="space-y-3 border-t border-[#ECEFF3] py-4 text-xs">
              <div>
                <label className="mb-1 block font-semibold text-[#334155]">Nama Pembeli</label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => {
                    setCustomerName(e.target.value);
                    setError(null);
                  }}
                  placeholder="Contoh: Ibu Ani"
                  className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs focus:border-[#0F766E] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-[#334155]">
                  No. HP / WhatsApp (Opsional)
                </label>
                <input
                  type="text"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="0812-xxxx-xxxx"
                  className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs focus:border-[#0F766E] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-[#334155]">
                  Alamat / Catatan Ambil di Toko
                </label>
                <input
                  type="text"
                  value={addressNote}
                  onChange={(e) => setAddressNote(e.target.value)}
                  placeholder="Contoh: Ambil sore jam 16.00"
                  className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs focus:border-[#0F766E] focus:outline-none"
                />
              </div>
              <div>
                <span className="mb-1.5 block font-semibold text-[#334155]">Metode Bayar</span>
                <div className="grid grid-cols-2 gap-1.5">
                  {METHODS.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setPaymentMethod(m)}
                      className={`rounded-md border px-2 py-1.5 text-[11.5px] font-medium cursor-pointer ${
                        paymentMethod === m
                          ? 'border-[#0F766E] bg-[#0F766E]/[0.08] text-[#0F766E]'
                          : 'border-[#CBD5E1] text-[#475569]'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Totals & Actions */}
        {summary.items.length > 0 && (
          <div className="space-y-3 border-t border-[#E2E6EC] bg-[#FAFBFD] px-5 py-4">
            <div className="space-y-1 text-xs tabular-nums">
              <div className="flex justify-between text-[#526071]">
                <span>Subtotal</span>
                <span className="font-mono">{formatRupiah(summary.regularSubtotal)}</span>
              </div>
              {summary.totalSavings > 0 && (
                <div className="flex justify-between font-medium text-[#15803D]">
                  <span>Hemat Harga Grosir</span>
                  <span className="font-mono">-{formatRupiah(summary.totalSavings)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-[#E2E6EC] pt-2 text-base font-bold text-[#111827]">
                <span>Total</span>
                <span className="font-mono">{formatRupiah(summary.total)}</span>
              </div>
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-lg bg-[#FEF2F2] px-3 py-2 text-xs font-medium text-[#B91C1C]"
              >
                {error}
              </p>
            )}

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={handleSaveOrder}
                className="min-h-[42px] rounded-lg bg-[#0F766E] px-3 py-2 text-xs font-semibold text-white hover:bg-[#115E59] cursor-pointer"
              >
                Simpan Pesanan
              </button>
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-semibold text-[#111827] hover:bg-[#F8FAFC]"
              >
                <MessageCircle className="h-4 w-4 text-[#15803D]" />
                Kirim ke WA
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
