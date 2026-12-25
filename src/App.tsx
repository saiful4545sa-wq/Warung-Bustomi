/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useState } from 'react';
import { LogOut, Menu, ShoppingBag, X } from 'lucide-react';
import { AboutContactView } from './components/AboutContactView';
import { CartDrawer } from './components/CartDrawer';
import { CatalogView } from './components/CatalogView';
import { HomeView } from './components/HomeView';
import { LoginGate } from './components/LoginGate';
import { ManageProductsView } from './components/ManageProductsView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { ProductDetailModal } from './components/ProductDetailModal';
import { SalesReportView } from './components/SalesReportView';
import {
  DEFAULT_STORE_PROFILE,
  INITIAL_PRODUCTS,
  createInitialOrders,
} from './data/bustomiData';
import {
  AppPage,
  CartItem,
  OrderRecord,
  PaymentMethod,
  Product,
  StoreGroup,
  StoreProfile,
  UserRole,
} from './types';
import { computeCart, generateOrderInvoice } from './utils/format';

const PRODUCTS_KEY = 'bustomi_store_v1_products';
const ORDERS_KEY = 'bustomi_store_v1_orders';
const PROFILE_KEY = 'bustomi_store_v1_profile';
const CART_KEY = 'bustomi_store_v1_cart';
const ROLE_SESSION_KEY = 'bustomi_store_v1_role';

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw) return JSON.parse(raw) as T;
  } catch {
    // ignore storage errors
  }
  return fallback;
}

function readSessionRole(): UserRole | null {
  try {
    const raw = sessionStorage.getItem(ROLE_SESSION_KEY);
    if (raw === 'pemilik' || raw === 'pembeli') return raw;
  } catch {
    // ignore storage errors
  }
  return null;
}

function normalizeProducts(list: Product[]): Product[] {
  const defaultBySku = new Map(INITIAL_PRODUCTS.map((p) => [p.sku.toLowerCase(), p.costPrice]));
  return list.map((p) => {
    const cost = Number.isFinite(p.costPrice)
      ? Math.max(0, Math.round(p.costPrice))
      : (defaultBySku.get(p.sku.toLowerCase()) ?? 0);
    return { ...p, costPrice: cost };
  });
}

function normalizeOrders(list: OrderRecord[]): OrderRecord[] {
  return list.map((ord) => {
    const items = (ord.items ?? []).map((it) => {
      const costPrice = Number.isFinite(it.costPrice) ? Math.max(0, Math.round(it.costPrice)) : 0;
      const lineCost = Number.isFinite(it.lineCost) ? it.lineCost : costPrice * it.qty;
      const lineProfit = Number.isFinite(it.lineProfit) ? it.lineProfit : it.lineTotal - lineCost;
      return { ...it, costPrice, lineCost, lineProfit };
    });
    const totalCost = Number.isFinite(ord.totalCost)
      ? ord.totalCost
      : items.reduce((s, it) => s + it.lineCost, 0);
    const totalProfit = Number.isFinite(ord.totalProfit)
      ? ord.totalProfit
      : ord.total - totalCost;
    return { ...ord, items, totalCost, totalProfit };
  });
}

export default function App() {
  const [userRole, setUserRole] = useState<UserRole | null>(() => readSessionRole());
  const [page, setPage] = useState<AppPage>('beranda');
  const [catalogInitialGroup, setCatalogInitialGroup] = useState<'Semua' | StoreGroup>('Semua');
  const [profile, setProfile] = useState<StoreProfile>(() => {
    const saved = readStorage<Partial<StoreProfile>>(PROFILE_KEY, {});
    return {
      ...DEFAULT_STORE_PROFILE,
      ...saved,
      profileImageUrl: saved.profileImageUrl || DEFAULT_STORE_PROFILE.profileImageUrl,
    };
  });
  const [products, setProducts] = useState<Product[]>(() => {
    const saved = readStorage<Product[]>(PRODUCTS_KEY, []);
    return saved.length > 0 ? normalizeProducts(saved) : INITIAL_PRODUCTS;
  });
  const [orders, setOrders] = useState<OrderRecord[]>(() => {
    try {
      const raw = localStorage.getItem(ORDERS_KEY);
      if (raw !== null) {
        const parsed = JSON.parse(raw) as OrderRecord[];
        return Array.isArray(parsed) ? normalizeOrders(parsed) : createInitialOrders();
      }
    } catch {
      // ignore storage errors
    }
    return createInitialOrders();
  });
  const [cart, setCart] = useState<CartItem[]>(() => readStorage<CartItem[]>(CART_KEY, []));
  const [detailProduct, setDetailProduct] = useState<Product | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [headerImgFailed, setHeaderImgFailed] = useState(false);

  const isOwner = userRole === 'pemilik';

  useEffect(() => {
    setHeaderImgFailed(false);
  }, [profile.profileImageUrl]);

  useEffect(() => {
    try {
      localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
    } catch {
      setToast('Penyimpanan penuh. Gunakan foto berukuran lebih kecil.');
    }
    document.title = `${profile.name} — Toko Listrik & ATK`;
  }, [profile]);

  useEffect(() => {
    try {
      localStorage.setItem(PRODUCTS_KEY, JSON.stringify(products));
    } catch {
      // ignore
    }
  }, [products]);

  useEffect(() => {
    try {
      localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
    } catch {
      // ignore
    }
  }, [orders]);

  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {
      // ignore
    }
  }, [cart]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  const notify = (msg: string) => setToast(msg);

  const reservedMap = useMemo(() => {
    const m: Record<string, number> = {};
    for (const ci of cart) {
      m[ci.productId] = (m[ci.productId] ?? 0) + ci.qty;
    }
    return m;
  }, [cart]);

  const cartSummary = useMemo(() => computeCart(cart, products), [cart, products]);

  const navigateTo = (nextPage: AppPage) => {
    if ((nextPage === 'kelola' || nextPage === 'laporan') && userRole !== 'pemilik') {
      notify('Akses ini hanya untuk pemilik warung.');
      return;
    }
    setPage(nextPage);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLogin = (role: UserRole) => {
    setUserRole(role);
    setPage('beranda');
    setMobileMenuOpen(false);
    try {
      sessionStorage.setItem(ROLE_SESSION_KEY, role);
    } catch {
      // ignore storage errors
    }
    notify(
      role === 'pemilik'
        ? 'Berhasil masuk sebagai Pemilik (akses penuh).'
        : 'Selamat berbelanja di Warung Listrik & ATK Bustomi.',
    );
  };

  const handleLogout = () => {
    setUserRole(null);
    setPage('beranda');
    setMobileMenuOpen(false);
    setCartOpen(false);
    setDetailProduct(null);
    try {
      sessionStorage.removeItem(ROLE_SESSION_KEY);
    } catch {
      // ignore storage errors
    }
  };

  const handleOpenCatalog = (group: 'Semua' | StoreGroup = 'Semua') => {
    setCatalogInitialGroup(group);
    navigateTo('katalog');
  };

  const handleAddToCart = (product: Product, qtyToAdd = 1, note = '') => {
    const already = reservedMap[product.id] ?? 0;
    if (product.stock <= 0) {
      notify(`Stok "${product.name}" sedang habis.`);
      return;
    }
    if (already + qtyToAdd > product.stock) {
      notify(
        `Stok "${product.name}" tersisa ${Math.max(0, product.stock - already)} ${product.unit}.`,
      );
      return;
    }
    setCart((prev) => {
      const idx = prev.findIndex((i) => i.productId === product.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = {
          ...next[idx],
          qty: next[idx].qty + qtyToAdd,
          note: note || next[idx].note,
        };
        return next;
      }
      return [...prev, { productId: product.id, qty: qtyToAdd, note }];
    });
    notify(`${product.name} ditambahkan ke keranjang.`);
  };

  const handleUpdateCartQty = (productId: string, delta: number) => {
    const product = products.find((p) => p.id === productId);
    if (!product) return;
    setCart((prev) => {
      const item = prev.find((i) => i.productId === productId);
      if (!item) return prev;
      const nextQty = item.qty + delta;
      if (nextQty <= 0) return prev.filter((i) => i.productId !== productId);
      if (delta > 0 && nextQty > product.stock) {
        notify(`Stok maksimal tercapai (${product.stock} ${product.unit}).`);
        return prev;
      }
      return prev.map((i) => (i.productId === productId ? { ...i, qty: nextQty } : i));
    });
  };

  const handleRemoveCartItem = (productId: string) => {
    setCart((prev) => prev.filter((i) => i.productId !== productId));
  };

  const handlePlaceOrder = (payload: {
    customerName: string;
    customerPhone: string;
    addressNote: string;
    paymentMethod: PaymentMethod;
  }) => {
    // Re-verify stock
    for (const item of cartSummary.items) {
      if (item.product.stock < item.qty) {
        notify(`Stok "${item.product.name}" tidak mencukupi.`);
        return;
      }
    }

    const order: OrderRecord = {
      id: `ord-${Date.now()}`,
      invoiceNumber: generateOrderInvoice(orders),
      createdAt: new Date().toISOString(),
      customerName: payload.customerName,
      customerPhone: payload.customerPhone,
      addressNote: payload.addressNote,
      paymentMethod: payload.paymentMethod,
      items: cartSummary.items.map((it) => ({
        productId: it.product.id,
        sku: it.product.sku,
        name: it.product.name,
        unit: it.product.unit,
        qty: it.qty,
        costPrice: it.costUnitPrice,
        unitPrice: it.effectiveUnitPrice,
        lineCost: it.lineCost,
        lineTotal: it.lineTotal,
        lineProfit: it.lineProfit,
        savings: it.savings,
      })),
      subtotal: cartSummary.regularSubtotal,
      totalSavings: cartSummary.totalSavings,
      totalCost: cartSummary.totalCost,
      totalProfit: cartSummary.totalProfit,
      total: cartSummary.total,
      status: 'Diproses',
    };

    const deductMap: Record<string, number> = {};
    for (const it of order.items) {
      deductMap[it.productId] = (deductMap[it.productId] ?? 0) + it.qty;
    }

    setProducts((prev) =>
      prev.map((p) => (deductMap[p.id] ? { ...p, stock: Math.max(0, p.stock - deductMap[p.id]) } : p)),
    );
    setOrders((prev) => [order, ...prev]);
    setCart([]);
    setCartOpen(false);
    notify(`Pesanan ${order.invoiceNumber} disimpan & stok diperbarui.`);
  };

  const handleUpdateOrderStatus = (orderId: string, status: OrderRecord['status']) => {
    const target = orders.find((o) => o.id === orderId);
    if (!target || target.status !== 'Diproses') return;

    if (status === 'Dibatalkan') {
      const restoreMap: Record<string, number> = {};
      for (const it of target.items) {
        restoreMap[it.productId] = (restoreMap[it.productId] ?? 0) + it.qty;
      }
      setProducts((prev) =>
        prev.map((p) => (restoreMap[p.id] ? { ...p, stock: p.stock + restoreMap[p.id] } : p)),
      );
      notify(`Pesanan ${target.invoiceNumber} dibatalkan dan stok dikembalikan.`);
    } else {
      notify(`Pesanan ${target.invoiceNumber} ditandai Selesai.`);
    }

    setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status } : o)));
  };

  const handleSaveProduct = (data: Omit<Product, 'id'>, editId?: string) => {
    if (editId) {
      setProducts((prev) => prev.map((p) => (p.id === editId ? { ...data, id: editId } : p)));
      notify(`Barang "${data.name}" diperbarui.`);
    } else {
      setProducts((prev) => [{ ...data, id: `bst-${Date.now()}` }, ...prev]);
      notify(`Barang "${data.name}" ditambahkan ke katalog.`);
    }
  };

  const handleBulkImportProducts = (items: Omit<Product, 'id'>[]) => {
    const existingSkus = new Set(products.map((p) => p.sku.toLowerCase()));
    const fresh = items
      .filter((it) => !existingSkus.has(it.sku.toLowerCase()))
      .map((it, idx) => ({ ...it, id: `bst-imp-${Date.now()}-${idx}` }));
    if (fresh.length === 0) {
      notify('Semua SKU di file CSV sudah terdaftar.');
      return;
    }
    setProducts((prev) => [...fresh, ...prev]);
    notify(`${fresh.length} barang baru berhasil diimpor dari CSV.`);
  };

  const handleRestockProduct = (productId: string, addQty: number) => {
    const target = products.find((p) => p.id === productId);
    setProducts((prev) =>
      prev.map((p) => (p.id === productId ? { ...p, stock: p.stock + addQty } : p)),
    );
    if (target) notify(`Stok "${target.name}" ditambah +${addQty} ${target.unit}.`);
  };

  const handleDeleteProduct = (productId: string) => {
    const target = products.find((p) => p.id === productId);
    setProducts((prev) => prev.filter((p) => p.id !== productId));
    setCart((prev) => prev.filter((i) => i.productId !== productId));
    if (target) notify(`"${target.name}" dihapus dari katalog.`);
  };

  if (!userRole) {
    return (
      <>
        <LoginGate storeProfile={profile} onLogin={handleLogin} />
        {toast && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-5 right-5 z-50 rounded-lg bg-[#111827] px-4 py-2.5 text-xs font-medium text-white shadow-lg"
          >
            {toast}
          </div>
        )}
      </>
    );
  }

  const navItems: { id: AppPage; label: string }[] = isOwner
    ? [
        { id: 'beranda', label: 'Beranda' },
        { id: 'katalog', label: 'Produk' },
        { id: 'kelola', label: 'Kelola Barang' },
        { id: 'laporan', label: 'Laporan' },
        { id: 'tentang', label: 'Tentang & Kontak' },
      ]
    : [
        { id: 'beranda', label: 'Beranda' },
        { id: 'katalog', label: 'Produk' },
        { id: 'tentang', label: 'Tentang & Kontak' },
      ];

  return (
    <div className="flex min-h-screen flex-col bg-[#F6F7F9] text-[#111827]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 border-b border-[#E2E6EC] bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[1320px] items-center justify-between gap-6 px-4 sm:px-6">
          {/* Zone 1: Compact profile image + wordmark */}
          <button
            type="button"
            onClick={() => navigateTo('beranda')}
            className="flex min-w-0 items-center gap-2.5 text-left whitespace-nowrap shrink-0 cursor-pointer"
          >
            {profile.profileImageUrl && !headerImgFailed && (
              <img
                src={profile.profileImageUrl}
                alt={`Foto ${profile.name}`}
                referrerPolicy="no-referrer"
                onError={() => setHeaderImgFailed(true)}
                className="h-8 w-8 shrink-0 rounded-lg border border-[#E2E6EC] object-cover"
              />
            )}
            <span className="max-w-[180px] truncate font-display text-base font-bold tracking-tight text-[#111827] sm:max-w-[260px] sm:text-lg">
              {profile.name}
            </span>
          </button>

          {/* Zone 2: Single-line role-appropriate nav links */}
          <nav
            aria-label="Navigasi toko"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-[#526071]"
          >
            {navItems.map((nav) => (
              <button
                key={nav.id}
                type="button"
                onClick={() =>
                  nav.id === 'katalog' ? handleOpenCatalog('Semua') : navigateTo(nav.id)
                }
                className={`border-b-2 py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  page === nav.id
                    ? 'border-[#0F766E] text-[#111827]'
                    : 'border-transparent hover:text-[#111827]'
                }`}
              >
                {nav.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: Cart action + compact logout */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#0F766E] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#115E59] whitespace-nowrap shrink-0 cursor-pointer tabular-nums"
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              Keranjang ({cartSummary.totalQty})
            </button>
            <button
              type="button"
              onClick={handleLogout}
              title="Keluar / Ganti Akun"
              aria-label="Keluar / Ganti Akun"
              className="hidden md:inline-flex h-[38px] w-[38px] items-center justify-center rounded-lg border border-[#E2E6EC] text-[#526071] transition-colors hover:border-[#CBD5E1] hover:text-[#111827] cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E2E6EC] text-[#334155] md:hidden cursor-pointer"
              aria-label="Menu"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <nav
            aria-label="Navigasi seluler"
            className="flex flex-col border-t border-[#E2E6EC] bg-white px-4 py-2 text-sm font-medium text-[#334155] md:hidden"
          >
            <button
              type="button"
              onClick={() => navigateTo('beranda')}
              className={`py-2.5 text-left ${page === 'beranda' ? 'text-[#0F766E]' : ''}`}
            >
              Beranda
            </button>
            <button
              type="button"
              onClick={() => handleOpenCatalog('Semua')}
              className={`py-2.5 text-left ${page === 'katalog' ? 'text-[#0F766E]' : ''}`}
            >
              Produk ({products.length})
            </button>
            {isOwner && (
              <>
                <button
                  type="button"
                  onClick={() => navigateTo('kelola')}
                  className={`py-2.5 text-left ${page === 'kelola' ? 'text-[#0F766E]' : ''}`}
                >
                  Kelola Barang
                </button>
                <button
                  type="button"
                  onClick={() => navigateTo('laporan')}
                  className={`py-2.5 text-left ${page === 'laporan' ? 'text-[#0F766E]' : ''}`}
                >
                  Laporan Penjualan &amp; Untung
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => navigateTo('tentang')}
              className={`py-2.5 text-left ${page === 'tentang' ? 'text-[#0F766E]' : ''}`}
            >
              Tentang &amp; Kontak
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="mt-1 flex items-center gap-2 border-t border-[#ECEFF3] py-2.5 text-left text-[#B91C1C]"
            >
              <LogOut className="h-4 w-4" />
              Keluar / Ganti Akun ({isOwner ? 'Pemilik' : 'Pembeli'})
            </button>
          </nav>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {page === 'beranda' && (
          <HomeView
            storeProfile={profile}
            products={products}
            reservedMap={reservedMap}
            isOwner={isOwner}
            onOpenCatalog={handleOpenCatalog}
            onOpenManage={() => navigateTo('kelola')}
            onOpenDetail={(p) => setDetailProduct(p)}
            onAddToCart={(p) => handleAddToCart(p, 1)}
          />
        )}

        {page === 'katalog' && (
          <CatalogView
            key={catalogInitialGroup}
            products={products}
            reservedMap={reservedMap}
            initialGroup={catalogInitialGroup}
            onOpenDetail={(p) => setDetailProduct(p)}
            onAddToCart={(p) => handleAddToCart(p, 1)}
          />
        )}

        {page === 'kelola' && isOwner && (
          <ManageProductsView
            products={products}
            orders={orders}
            onSaveProduct={handleSaveProduct}
            onBulkImportProducts={handleBulkImportProducts}
            onRestockProduct={handleRestockProduct}
            onDeleteProduct={handleDeleteProduct}
            onUpdateOrderStatus={handleUpdateOrderStatus}
            onNotify={notify}
          />
        )}

        {page === 'laporan' && isOwner && (
          <SalesReportView orders={orders} onNotify={notify} />
        )}

        {page === 'tentang' && (
          <AboutContactView
            profile={profile}
            isOwner={isOwner}
            onSaveProfile={setProfile}
            onNotify={notify}
          />
        )}
      </main>

      {/* Standard Store Footer */}
      <footer className="border-t border-[#E2E6EC] bg-white">
        <div className="mx-auto grid max-w-[1320px] grid-cols-1 gap-6 px-4 py-8 text-xs text-[#526071] sm:grid-cols-3 sm:px-6">
          <div>
            <p className="font-display text-sm font-bold text-[#111827]">{profile.name}</p>
            <p className="mt-1.5 leading-relaxed">{profile.address}</p>
            <p className="mt-1">{profile.openHours}</p>
          </div>

          <div className="flex flex-col gap-1.5">
            <p className="font-semibold text-[#111827]">Menu Toko</p>
            <button
              type="button"
              onClick={() => navigateTo('beranda')}
              className="w-fit hover:text-[#0F766E] cursor-pointer"
            >
              Beranda
            </button>
            <button
              type="button"
              onClick={() => handleOpenCatalog('Semua')}
              className="w-fit hover:text-[#0F766E] cursor-pointer"
            >
              Katalog Produk
            </button>
            {isOwner && (
              <>
                <button
                  type="button"
                  onClick={() => navigateTo('kelola')}
                  className="w-fit hover:text-[#0F766E] cursor-pointer"
                >
                  Kelola &amp; Template Barang
                </button>
                <button
                  type="button"
                  onClick={() => navigateTo('laporan')}
                  className="w-fit hover:text-[#0F766E] cursor-pointer"
                >
                  Laporan Penjualan &amp; Untung
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => navigateTo('tentang')}
              className="w-fit hover:text-[#0F766E] cursor-pointer"
            >
              Tentang &amp; Kontak
            </button>
          </div>

          <div className="flex flex-col items-start justify-between gap-3">
            <div>
              <p className="font-semibold text-[#111827]">Kontak &amp; Aplikasi</p>
              <p className="mt-1 font-mono tabular-nums">{profile.phone}</p>
              <p className="mt-1.5 text-[11.5px] text-[#64748B]">
                Masuk sebagai: <strong className="text-[#111827]">{isOwner ? 'Pemilik' : 'Pembeli'}</strong>
                {' · '}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="font-medium text-[#0F766E] hover:underline cursor-pointer"
                >
                  Keluar / Ganti Akun
                </button>
              </p>
            </div>
            <PWAInstallButton
              variant="compact"
              onInstalled={() => notify('Aplikasi berhasil dipasang.')}
            />
          </div>
        </div>
      </footer>

      <OfflineIndicator />

      {/* Product Detail Modal */}
      {detailProduct && (
        <ProductDetailModal
          product={detailProduct}
          reservedQty={reservedMap[detailProduct.id] ?? 0}
          storeProfile={profile}
          onAddToCart={handleAddToCart}
          onClose={() => setDetailProduct(null)}
        />
      )}

      {/* Slide-over Cart Drawer */}
      {cartOpen && (
        <CartDrawer
          cart={cart}
          products={products}
          storeProfile={profile}
          onUpdateQty={handleUpdateCartQty}
          onRemoveItem={handleRemoveCartItem}
          onClearCart={() => {
            setCart([]);
            notify('Keranjang dikosongkan.');
          }}
          onPlaceOrder={handlePlaceOrder}
          onClose={() => setCartOpen(false)}
        />
      )}

      {/* Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 rounded-lg bg-[#111827] px-4 py-2.5 text-xs font-medium text-white shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
