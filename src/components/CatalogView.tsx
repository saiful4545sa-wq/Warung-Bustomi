import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { Product, StockStatus, StoreGroup } from '../types';
import { getStockStatus } from '../utils/format';
import { ProductCard } from './ProductCard';

interface CatalogViewProps {
  products: Product[];
  reservedMap: Record<string, number>;
  initialGroup: 'Semua' | StoreGroup;
  onOpenDetail: (product: Product) => void;
  onAddToCart: (product: Product) => void;
}

type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'name-asc';

export function CatalogView({
  products,
  reservedMap,
  initialGroup,
  onOpenDetail,
  onAddToCart,
}: CatalogViewProps) {
  const [groupFilter, setGroupFilter] = useState<'Semua' | StoreGroup>(initialGroup);
  const [categoryFilter, setCategoryFilter] = useState('Semua');
  const [stockFilter, setStockFilter] = useState<'Semua' | StockStatus>('Semua');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('featured');

  const categories = useMemo(() => {
    const subset =
      groupFilter === 'Semua' ? products : products.filter((p) => p.group === groupFilter);
    return ['Semua', ...Array.from(new Set(subset.map((p) => p.category)))];
  }, [products, groupFilter]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = products.filter((p) => {
      const grpOk = groupFilter === 'Semua' || p.group === groupFilter;
      const catOk = categoryFilter === 'Semua' || p.category === categoryFilter;
      const avail = Math.max(0, p.stock - (reservedMap[p.id] ?? 0));
      const stkOk = stockFilter === 'Semua' || getStockStatus({ stock: avail, minStock: p.minStock }) === stockFilter;
      const qOk =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q);
      return grpOk && catOk && stkOk && qOk;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'price-asc') return a.price - b.price;
      if (sortBy === 'price-desc') return b.price - a.price;
      if (sortBy === 'name-asc') return a.name.localeCompare(b.name, 'id');
      return (b.featured ? 1 : 0) - (a.featured ? 1 : 0);
    });
  }, [products, groupFilter, categoryFilter, stockFilter, search, sortBy, reservedMap]);

  const handleGroupChange = (next: 'Semua' | StoreGroup) => {
    setGroupFilter(next);
    setCategoryFilter('Semua');
  };

  return (
    <section className="mx-auto max-w-[1320px] space-y-6 px-4 py-8 sm:px-6 lg:py-10">
      <div className="flex flex-col justify-between gap-4 border-b border-[#E2E6EC] pb-5 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#111827] sm:text-3xl">
            Katalog Produk
          </h1>
          <p className="mt-1 text-sm text-[#526071] tabular-nums">
            Menampilkan {filtered.length} dari {products.length} barang listrik & ATK.
          </p>
        </div>

        {/* Group Segmented Control */}
        <div className="flex items-center gap-1 rounded-lg bg-[#EBEEF3] p-1 w-fit">
          {(['Semua', 'Listrik', 'ATK'] as const).map((grp) => (
            <button
              key={grp}
              type="button"
              onClick={() => handleGroupChange(grp)}
              className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                groupFilter === grp
                  ? 'bg-white text-[#111827] shadow-xs'
                  : 'text-[#526071] hover:text-[#111827]'
              }`}
            >
              {grp}
            </button>
          ))}
        </div>
      </div>

      {/* Search, Stock & Sort Bar */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari lampu, kabel, kertas HVS, pulpen, merek, atau SKU..."
            className="w-full rounded-lg border border-[#CBD5E1] bg-white py-2.5 pl-10 pr-3 text-sm focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <select
            value={stockFilter}
            onChange={(e) => setStockFilter(e.target.value as 'Semua' | StockStatus)}
            aria-label="Filter status stok"
            className="min-h-[42px] rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-medium text-[#111827] focus:border-[#0F766E] focus:outline-none"
          >
            <option value="Semua">Semua Stok</option>
            <option value="Tersedia">Tersedia</option>
            <option value="Menipis">Menipis</option>
            <option value="Habis">Habis</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            aria-label="Urutkan produk"
            className="min-h-[42px] rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-medium text-[#111827] focus:border-[#0F766E] focus:outline-none"
          >
            <option value="featured">Urutkan: Pilihan</option>
            <option value="price-asc">Harga Termurah</option>
            <option value="price-desc">Harga Termahal</option>
            <option value="name-asc">Nama A–Z</option>
          </select>
        </div>
      </div>

      {/* Category Filter Buttons */}
      <div className="flex flex-wrap items-center gap-1.5">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategoryFilter(cat)}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              categoryFilter === cat
                ? 'bg-[#111827] text-white'
                : 'border border-[#E2E6EC] bg-white text-[#526071] hover:text-[#111827]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-[#E2E6EC] bg-white p-12 text-center">
          <p className="text-sm font-medium text-[#334155]">
            Barang tidak ditemukan untuk pencarian atau filter tersebut.
          </p>
          <button
            type="button"
            onClick={() => {
              setGroupFilter('Semua');
              setCategoryFilter('Semua');
              setStockFilter('Semua');
              setSearch('');
            }}
            className="mt-3 text-xs font-semibold text-[#0F766E] hover:underline cursor-pointer"
          >
            Tampilkan semua produk
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              reservedQty={reservedMap[product.id] ?? 0}
              onOpenDetail={onOpenDetail}
              onAddToCart={onAddToCart}
            />
          ))}
        </div>
      )}
    </section>
  );
}
