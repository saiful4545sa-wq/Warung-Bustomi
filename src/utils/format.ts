import { CartItem, ComputedCartItem, OrderRecord, Product, StockStatus, StoreGroup } from '../types';

export function formatRupiah(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(safe);
}

export function formatDateTimeID(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '-';
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}

export function formatDateKeyLocal(isoOrDate: string | Date): string {
  const d = typeof isoOrDate === 'string' ? new Date(isoOrDate) : isoOrDate;
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate(),
  ).padStart(2, '0')}`;
}

export function formatDateLabelID(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  if (!y || !m || !d) return dateKey;
  const date = new Date(y, m - 1, d);
  const todayKey = formatDateKeyLocal(new Date());
  const yest = new Date();
  yest.setDate(yest.getDate() - 1);
  const yestKey = formatDateKeyLocal(yest);

  const formatted = new Intl.DateTimeFormat('id-ID', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);

  if (dateKey === todayKey) return `Hari Ini (${formatted})`;
  if (dateKey === yestKey) return `Kemarin (${formatted})`;
  return formatted;
}

export function getStockStatus(product: Pick<Product, 'stock' | 'minStock'>): StockStatus {
  if (product.stock <= 0) return 'Habis';
  if (product.stock <= product.minStock) return 'Menipis';
  return 'Tersedia';
}

export function generateAutoSku(group: StoreGroup, existing: Product[]): string {
  const prefix = group === 'Listrik' ? 'LST-' : 'ATK-';
  let maxNum = 0;
  for (const p of existing) {
    if (p.sku.startsWith(prefix)) {
      const parsed = parseInt(p.sku.slice(prefix.length), 10);
      if (Number.isFinite(parsed) && parsed > maxNum) maxNum = parsed;
    }
  }
  return `${prefix}${String(maxNum + 1).padStart(3, '0')}`;
}

export function generateOrderInvoice(existing: OrderRecord[]): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const prefix = `BST-${y}${m}${d}-`;
  let maxSeq = 0;
  for (const ord of existing) {
    if (ord.invoiceNumber.startsWith(prefix)) {
      const parsed = parseInt(ord.invoiceNumber.slice(prefix.length), 10);
      if (Number.isFinite(parsed) && parsed > maxSeq) maxSeq = parsed;
    }
  }
  return `${prefix}${String(maxSeq + 1).padStart(4, '0')}`;
}

export function computeCart(cart: CartItem[], products: Product[]): {
  items: ComputedCartItem[];
  regularSubtotal: number;
  totalSavings: number;
  totalCost: number;
  totalProfit: number;
  total: number;
  totalQty: number;
} {
  const items: ComputedCartItem[] = [];
  for (const ci of cart) {
    const product = products.find((p) => p.id === ci.productId);
    if (!product || ci.qty <= 0) continue;
    const isWholesaleActive = !!(
      product.wholesaleMinQty &&
      product.wholesaleUnitPrice &&
      ci.qty >= product.wholesaleMinQty &&
      product.wholesaleUnitPrice < product.price
    );
    const effectiveUnitPrice = isWholesaleActive
      ? product.wholesaleUnitPrice!
      : product.price;
    const costUnitPrice = Number.isFinite(product.costPrice)
      ? Math.max(0, Math.round(product.costPrice))
      : 0;
    const regularLine = product.price * ci.qty;
    const lineTotal = effectiveUnitPrice * ci.qty;
    const lineCost = costUnitPrice * ci.qty;
    const lineProfit = lineTotal - lineCost;

    items.push({
      product,
      qty: ci.qty,
      note: ci.note ?? '',
      regularUnitPrice: product.price,
      effectiveUnitPrice,
      costUnitPrice,
      isWholesaleActive,
      lineTotal,
      lineCost,
      lineProfit,
      savings: Math.max(0, regularLine - lineTotal),
    });
  }
  const regularSubtotal = items.reduce((s, i) => s + i.regularUnitPrice * i.qty, 0);
  const totalSavings = items.reduce((s, i) => s + i.savings, 0);
  const total = Math.max(0, regularSubtotal - totalSavings);
  const totalCost = items.reduce((s, i) => s + i.lineCost, 0);
  const totalProfit = total - totalCost;
  const totalQty = items.reduce((s, i) => s + i.qty, 0);
  return { items, regularSubtotal, totalSavings, totalCost, totalProfit, total, totalQty };
}

export function exportProductsToCsv(products: Product[]): void {
  const headers = [
    'sku',
    'nama',
    'grup',
    'kategori',
    'merek',
    'harga_modal',
    'harga_jual',
    'satuan',
    'stok',
    'min_stok',
    'min_grosir',
    'harga_grosir',
    'spesifikasi',
    'deskripsi',
  ];
  const escapeCsv = (val: string | number | undefined) => {
    const s = String(val ?? '');
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  const rows = products.map((p) =>
    [
      p.sku,
      p.name,
      p.group,
      p.category,
      p.brand,
      p.costPrice,
      p.price,
      p.unit,
      p.stock,
      p.minStock,
      p.wholesaleMinQty ?? '',
      p.wholesaleUnitPrice ?? '',
      p.specs,
      p.description,
    ]
      .map(escapeCsv)
      .join(','),
  );
  const csv = '\uFEFF' + [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'daftar-barang-bustomi.csv';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function downloadCsvTemplate(): void {
  const headers = [
    'sku',
    'nama',
    'grup',
    'kategori',
    'merek',
    'harga_modal',
    'harga_jual',
    'satuan',
    'stok',
    'min_stok',
    'min_grosir',
    'harga_grosir',
    'spesifikasi',
    'deskripsi',
  ];
  const sample = [
    'LST-101,Baterai Alkaline AA (Isi 2),Listrik,Baterai & Perkakas,PowerPlus,11500,16000,pak,20,5,5,14500,AA 1.5V Isi 2,Baterai tahan lama untuk jam dinding dan remote',
    'ATK-101,Map Plastik Kancing F4,ATK,Map & Arsip,KantorRapi,3000,5000,pcs,40,10,12,4200,Ukuran Folio F4 Bening,Map arsip tahan air dengan kancing pengunci',
  ];
  const csv = '\uFEFF' + [headers.join(','), ...sample].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'template-tambah-barang-bustomi.csv';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportDailyReportCsv(
  rows: {
    dateKey: string;
    orderCount: number;
    itemsSold: number;
    revenue: number;
    cost: number;
    profit: number;
    marginPct: number;
  }[],
): void {
  const headers = [
    'tanggal',
    'jumlah_pesanan',
    'item_terjual',
    'omzet_rp',
    'modal_rp',
    'keuntungan_rp',
    'margin_persen',
  ];
  const body = rows.map((r) =>
    [
      r.dateKey,
      r.orderCount,
      r.itemsSold,
      r.revenue,
      r.cost,
      r.profit,
      r.marginPct.toFixed(1),
    ].join(','),
  );
  const csv = '\uFEFF' + [headers.join(','), ...body].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'laporan-penjualan-keuntungan-bustomi.csv';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        current += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}
