export type StockStatus = 'Tersedia' | 'Menipis' | 'Habis';

export type StoreGroup = 'Listrik' | 'ATK';

export type UserRole = 'pemilik' | 'pembeli';

export type AppPage = 'beranda' | 'katalog' | 'kelola' | 'laporan' | 'tentang';

export type PaymentMethod = 'Tunai' | 'QRIS' | 'Transfer Bank' | 'WhatsApp COD';

export interface Product {
  id: string;
  sku: string;
  name: string;
  group: StoreGroup;
  category: string;
  brand: string;
  costPrice: number; // harga modal / beli satuan (integer Rupiah)
  price: number; // harga jual satuan (integer Rupiah)
  unit: string; // pcs, box, rim, meter, roll, set
  stock: number;
  minStock: number;
  imageUrl?: string; // optional photo path or external URL
  description: string;
  specs: string; // spesifikasi singkat (mis. "9 Watt · E27 · 6500K")
  wholesaleMinQty?: number;
  wholesaleUnitPrice?: number;
  featured?: boolean;
}

export interface ProductTemplate {
  id: string;
  label: string;
  group: StoreGroup;
  category: string;
  unit: string;
  minStock: number;
  defaultCostPrice: number;
  defaultPrice: number;
  defaultSpecs: string;
  defaultDescription: string;
  imageUrl: string;
}

export interface CartItem {
  productId: string;
  qty: number;
  note?: string;
}

export interface ComputedCartItem {
  product: Product;
  qty: number;
  note: string;
  regularUnitPrice: number;
  effectiveUnitPrice: number;
  costUnitPrice: number;
  isWholesaleActive: boolean;
  lineTotal: number;
  lineCost: number;
  lineProfit: number;
  savings: number;
}

export interface OrderRecord {
  id: string;
  invoiceNumber: string;
  createdAt: string;
  customerName: string;
  customerPhone: string;
  addressNote: string;
  paymentMethod: PaymentMethod;
  items: {
    productId: string;
    sku: string;
    name: string;
    unit: string;
    qty: number;
    costPrice: number; // snapshot harga modal saat transaksi
    unitPrice: number; // snapshot harga jual saat transaksi
    lineCost: number;
    lineTotal: number;
    lineProfit: number;
    savings: number;
  }[];
  subtotal: number;
  totalSavings: number;
  totalCost: number;
  totalProfit: number;
  total: number;
  status: 'Diproses' | 'Selesai' | 'Dibatalkan';
}

export interface StoreProfile {
  name: string;
  tagline: string;
  address: string;
  phone: string; // format bebas untuk tampil
  whatsapp: string; // format 628xxx untuk tautan wa.me
  openHours: string;
  about: string;
  services: string[];
  profileImageUrl?: string; // foto/gambar profil warung (URL atau Data URL terkompresi)
}
