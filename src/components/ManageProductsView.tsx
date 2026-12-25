import { useMemo, useRef, useState } from 'react';
import {
  Check,
  Download,
  ImagePlus,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  CATEGORY_PRESETS_BY_GROUP,
  PRODUCT_TEMPLATES,
  STORE_IMAGES,
} from '../data/bustomiData';
import {
  OrderRecord,
  Product,
  ProductTemplate,
  StockStatus,
  StoreGroup,
} from '../types';
import {
  downloadCsvTemplate,
  exportProductsToCsv,
  formatDateTimeID,
  formatRupiah,
  generateAutoSku,
  getStockStatus,
  parseCsvLine,
} from '../utils/format';
import { readAndCompressImageFile } from '../utils/image';
import { ConfirmDialog } from './ConfirmDialog';

interface ManageProductsViewProps {
  products: Product[];
  orders: OrderRecord[];
  onSaveProduct: (data: Omit<Product, 'id'>, editId?: string) => void;
  onBulkImportProducts: (items: Omit<Product, 'id'>[]) => void;
  onRestockProduct: (productId: string, addQty: number) => void;
  onDeleteProduct: (productId: string) => void;
  onUpdateOrderStatus: (orderId: string, status: OrderRecord['status']) => void;
  onNotify: (msg: string) => void;
}

type ManageTab = 'tambah' | 'daftar' | 'pesanan';

const IMAGE_CHOICES = [
  { label: 'Lampu LED', url: STORE_IMAGES.ledBulb },
  { label: 'Stop Kontak', url: STORE_IMAGES.powerStrip },
  { label: 'Kabel & Isolasi', url: STORE_IMAGES.cableRoll },
  { label: 'Buku & Pulpen', url: STORE_IMAGES.notebooksPens },
  { label: 'Kertas & ATK', url: STORE_IMAGES.hvsStationery },
  { label: 'Tanpa Foto', url: '' },
];

export function ManageProductsView({
  products,
  orders,
  onSaveProduct,
  onBulkImportProducts,
  onRestockProduct,
  onDeleteProduct,
  onUpdateOrderStatus,
  onNotify,
}: ManageProductsViewProps) {
  const [subTab, setSubTab] = useState<ManageTab>('tambah');
  const [editingId, setEditingId] = useState<string | null>(null);

  // Form states
  const [group, setGroup] = useState<StoreGroup>('Listrik');
  const [sku, setSku] = useState(() => generateAutoSku('Listrik', products));
  const [name, setName] = useState('');
  const [category, setCategory] = useState(CATEGORY_PRESETS_BY_GROUP.Listrik[0]);
  const [brand, setBrand] = useState('');
  const [costPrice, setCostPrice] = useState('');
  const [price, setPrice] = useState('');
  const [unit, setUnit] = useState('pcs');
  const [stock, setStock] = useState('15');
  const [minStock, setMinStock] = useState('5');
  const [wholesaleMinQty, setWholesaleMinQty] = useState('');
  const [wholesaleUnitPrice, setWholesaleUnitPrice] = useState('');
  const [specs, setSpecs] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState(STORE_IMAGES.ledBulb);
  const [featured, setFeatured] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // List filter states
  const [search, setSearch] = useState('');
  const [groupFilter, setGroupFilter] = useState<'Semua' | StoreGroup>('Semua');
  const [statusFilter, setStatusFilter] = useState<'Semua' | StockStatus>('Semua');
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [restockTarget, setRestockTarget] = useState<Product | null>(null);
  const [restockQty, setRestockQty] = useState('10');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [previewImgFailed, setPreviewImgFailed] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const productPhotoInputRef = useRef<HTMLInputElement>(null);

  const handleProductPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setPhotoError(null);
    setUploadingPhoto(true);
    try {
      const dataUrl = await readAndCompressImageFile(file, 760, 0.8);
      setImageUrl(dataUrl);
      setPreviewImgFailed(false);
      onNotify('Foto produk berhasil dipilih.');
    } catch (err) {
      setPhotoError(
        err instanceof Error ? err.message : 'Gagal memproses foto produk.',
      );
    } finally {
      setUploadingPhoto(false);
    }
  };

  const stats = useMemo(() => {
    let menipis = 0;
    let habis = 0;
    for (const p of products) {
      const s = getStockStatus(p);
      if (s === 'Menipis') menipis += 1;
      else if (s === 'Habis') habis += 1;
    }
    return { total: products.length, menipis, habis };
  }, [products]);

  const applyTemplate = (tpl: ProductTemplate) => {
    setEditingId(null);
    setGroup(tpl.group);
    setSku(generateAutoSku(tpl.group, products));
    setCategory(tpl.category);
    setUnit(tpl.unit);
    setMinStock(String(tpl.minStock));
    setCostPrice(String(tpl.defaultCostPrice));
    setPrice(String(tpl.defaultPrice));
    setSpecs(tpl.defaultSpecs);
    setDescription(tpl.defaultDescription);
    setImageUrl(tpl.imageUrl);
    setFormError(null);
    onNotify(`${tpl.label} diterapkan ke formulir.`);
  };

  const resetForm = (targetGroup: StoreGroup = 'Listrik') => {
    setEditingId(null);
    setGroup(targetGroup);
    setSku(generateAutoSku(targetGroup, products));
    setName('');
    setCategory(CATEGORY_PRESETS_BY_GROUP[targetGroup][0]);
    setBrand('');
    setCostPrice('');
    setPrice('');
    setUnit('pcs');
    setStock('15');
    setMinStock('5');
    setWholesaleMinQty('');
    setWholesaleUnitPrice('');
    setSpecs('');
    setDescription('');
    setImageUrl(
      targetGroup === 'Listrik' ? STORE_IMAGES.ledBulb : STORE_IMAGES.notebooksPens,
    );
    setFeatured(false);
    setFormError(null);
  };

  const handleStartEdit = (product: Product) => {
    setEditingId(product.id);
    setGroup(product.group);
    setSku(product.sku);
    setName(product.name);
    setCategory(product.category);
    setBrand(product.brand);
    setCostPrice(String(product.costPrice ?? 0));
    setPrice(String(product.price));
    setUnit(product.unit);
    setStock(String(product.stock));
    setMinStock(String(product.minStock));
    setWholesaleMinQty(product.wholesaleMinQty ? String(product.wholesaleMinQty) : '');
    setWholesaleUnitPrice(product.wholesaleUnitPrice ? String(product.wholesaleUnitPrice) : '');
    setSpecs(product.specs);
    setDescription(product.description);
    setImageUrl(product.imageUrl ?? '');
    setFeatured(!!product.featured);
    setFormError(null);
    setSubTab('tambah');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleGroupChange = (next: StoreGroup) => {
    setGroup(next);
    if (!editingId) {
      setSku(generateAutoSku(next, products));
      setCategory(CATEGORY_PRESETS_BY_GROUP[next][0]);
      setImageUrl(next === 'Listrik' ? STORE_IMAGES.ledBulb : STORE_IMAGES.notebooksPens);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const trimmedName = name.trim();
    const trimmedSku = sku.trim().toUpperCase();
    const parsedCostPrice = costPrice.trim() === '' ? 0 : parseInt(costPrice, 10);
    const parsedPrice = parseInt(price, 10);
    const parsedStock = parseInt(stock, 10);
    const parsedMinStock = parseInt(minStock, 10);

    if (!trimmedName) {
      setFormError('Nama barang wajib diisi.');
      return;
    }
    if (!trimmedSku) {
      setFormError('Kode SKU wajib diisi.');
      return;
    }
    const duplicate = products.some(
      (p) => p.sku.toLowerCase() === trimmedSku.toLowerCase() && p.id !== editingId,
    );
    if (duplicate) {
      setFormError(`Kode SKU "${trimmedSku}" sudah digunakan barang lain.`);
      return;
    }
    if (!Number.isFinite(parsedCostPrice) || parsedCostPrice < 0) {
      setFormError('Harga modal tidak boleh bernilai negatif.');
      return;
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setFormError('Harga jual satuan harus berupa angka lebih dari Rp0.');
      return;
    }
    if (!Number.isFinite(parsedStock) || parsedStock < 0) {
      setFormError('Stok tidak boleh bernilai negatif.');
      return;
    }

    const payload: Omit<Product, 'id'> = {
      sku: trimmedSku,
      name: trimmedName,
      group,
      category: category.trim() || 'Umum',
      brand: brand.trim() || 'Umum',
      costPrice: parsedCostPrice,
      price: parsedPrice,
      unit: unit.trim() || 'pcs',
      stock: parsedStock,
      minStock: Number.isFinite(parsedMinStock) && parsedMinStock >= 0 ? parsedMinStock : 5,
      imageUrl: imageUrl.trim() || undefined,
      specs: specs.trim(),
      description:
        description.trim() ||
        `${trimmedName} tersedia di Warung Listrik & ATK Bustomi dengan kondisi baru dan siap ambil.`,
      featured,
    };

    const wMin = parseInt(wholesaleMinQty, 10);
    const wPrice = parseInt(wholesaleUnitPrice, 10);
    if (Number.isFinite(wMin) && wMin >= 2 && Number.isFinite(wPrice) && wPrice > 0) {
      if (wPrice >= parsedPrice) {
        setFormError('Harga grosir harus lebih murah dari harga satuan normal.');
        return;
      }
      payload.wholesaleMinQty = wMin;
      payload.wholesaleUnitPrice = wPrice;
    }

    onSaveProduct(payload, editingId ?? undefined);
    resetForm(group);
  };

  const handleCsvFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result ?? '').replace(/^\uFEFF/, '');
      const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
      if (lines.length < 2) {
        onNotify('File CSV kosong atau tidak memiliki baris data.');
        return;
      }
      const imported: Omit<Product, 'id'>[] = [];
      for (let i = 1; i < lines.length; i++) {
        const cols = parseCsvLine(lines[i]);
        const [
          rawSku,
          rawName,
          rawGroup,
          rawCat,
          rawBrand,
          rawCostPrice,
          rawPrice,
          rawUnit,
          rawStock,
          rawMin,
          rawWMin,
          rawWPrice,
          rawSpecs,
          rawDesc,
        ] = cols;
        const cVal = parseInt(rawCostPrice, 10);
        const pVal = parseInt(rawPrice, 10);
        const sVal = parseInt(rawStock, 10);
        if (!rawName || !Number.isFinite(pVal) || pVal <= 0) continue;
        const grp: StoreGroup = rawGroup?.toLowerCase() === 'atk' ? 'ATK' : 'Listrik';
        imported.push({
          sku: (rawSku || `${grp === 'Listrik' ? 'LST' : 'ATK'}-${100 + i}`).toUpperCase(),
          name: rawName,
          group: grp,
          category: rawCat || CATEGORY_PRESETS_BY_GROUP[grp][0],
          brand: rawBrand || 'Umum',
          costPrice: Number.isFinite(cVal) && cVal >= 0 ? cVal : 0,
          price: pVal,
          unit: rawUnit || 'pcs',
          stock: Number.isFinite(sVal) && sVal >= 0 ? sVal : 0,
          minStock: parseInt(rawMin, 10) || 5,
          wholesaleMinQty: parseInt(rawWMin, 10) >= 2 ? parseInt(rawWMin, 10) : undefined,
          wholesaleUnitPrice: parseInt(rawWPrice, 10) > 0 ? parseInt(rawWPrice, 10) : undefined,
          specs: rawSpecs || '',
          description: rawDesc || `${rawName} tersedia di Warung Listrik & ATK Bustomi.`,
          imageUrl: grp === 'Listrik' ? STORE_IMAGES.ledBulb : STORE_IMAGES.notebooksPens,
        });
      }
      if (imported.length === 0) {
        onNotify('Tidak ada baris valid yang bisa diimpor dari CSV.');
        return;
      }
      onBulkImportProducts(imported);
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  const filteredList = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const grpOk = groupFilter === 'Semua' || p.group === groupFilter;
      const stkOk = statusFilter === 'Semua' || getStockStatus(p) === statusFilter;
      const qOk =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q);
      return grpOk && stkOk && qOk;
    });
  }, [products, groupFilter, statusFilter, search]);

  const handleConfirmRestock = (e: React.FormEvent) => {
    e.preventDefault();
    if (!restockTarget) return;
    const qty = parseInt(restockQty, 10);
    if (!Number.isFinite(qty) || qty <= 0) return;
    onRestockProduct(restockTarget.id, qty);
    setRestockTarget(null);
    setRestockQty('10');
  };

  return (
    <section className="mx-auto max-w-[1320px] space-y-6 px-4 py-8 sm:px-6 lg:py-10">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#E2E6EC] pb-5 lg:flex-row lg:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#111827] sm:text-3xl">
            Kelola Barang & Template Tambah Produk
          </h1>
          <p className="mt-1 text-sm text-[#526071] tabular-nums">
            {stats.total} barang terdaftar · {stats.menipis} menipis · {stats.habis} habis
          </p>
        </div>

        {/* CSV Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={downloadCsvTemplate}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-medium text-[#111827] hover:bg-[#F8FAFC] whitespace-nowrap cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            Template CSV
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-medium text-[#111827] hover:bg-[#F8FAFC] whitespace-nowrap cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5" />
            Impor CSV
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            onChange={handleCsvFileUpload}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => {
              exportProductsToCsv(products);
              onNotify('Daftar barang berhasil diunduh (CSV).');
            }}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#111827] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#1F2937] whitespace-nowrap cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            Ekspor Data
          </button>
        </div>
      </div>

      {/* Inner Sub Tabs */}
      <div className="flex items-center gap-6 border-b border-[#E2E6EC] overflow-x-auto">
        {(
          [
            { id: 'tambah', label: editingId ? 'Edit Barang' : 'Template Tambah Barang' },
            { id: 'daftar', label: `Daftar & Stok (${products.length})` },
            { id: 'pesanan', label: `Pesanan Masuk (${orders.length})` },
          ] as { id: ManageTab; label: string }[]
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSubTab(tab.id)}
            className={`border-b-2 py-3 text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === tab.id
                ? 'border-[#0F766E] text-[#0F766E]'
                : 'border-transparent text-[#526071] hover:text-[#111827]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: Quick Templates + Full Add/Edit Product Form */}
      {subTab === 'tambah' && (
        <div className="space-y-6">
          {/* One-click Template Buttons */}
          {!editingId && (
            <div>
              <p className="mb-2.5 text-xs font-semibold text-[#334155]">
                Pilih template cepat (mengisi kategori, satuan, spesifikasi & foto otomatis):
              </p>
              <div className="flex flex-wrap gap-2">
                {PRODUCT_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => applyTemplate(tpl)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2 text-xs font-medium text-[#111827] transition-colors hover:border-[#0F766E] hover:text-[#0F766E] whitespace-nowrap cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5 text-[#0F766E]" />
                    {tpl.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
            {/* Form */}
            <form
              onSubmit={handleSubmit}
              className="space-y-5 rounded-xl border border-[#E2E6EC] bg-white p-6"
            >
              <div className="flex items-center justify-between border-b border-[#ECEFF3] pb-3.5">
                <h2 className="text-base font-semibold text-[#111827]">
                  {editingId ? 'Edit Detail Barang' : 'Formulir Penambahan Barang'}
                </h2>
                {editingId && (
                  <button
                    type="button"
                    onClick={() => resetForm('Listrik')}
                    className="text-xs font-medium text-[#526071] hover:text-[#111827] cursor-pointer"
                  >
                    Batal edit
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 text-xs sm:grid-cols-2">
                <div>
                  <span className="mb-1.5 block font-semibold text-[#334155]">Grup Barang</span>
                  <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-[#F1F4F7] p-1">
                    {(['Listrik', 'ATK'] as const).map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => handleGroupChange(g)}
                        className={`rounded-md py-1.5 text-xs font-medium cursor-pointer ${
                          group === g
                            ? 'bg-white text-[#111827] shadow-xs'
                            : 'text-[#526071] hover:text-[#111827]'
                        }`}
                      >
                        {g}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block font-semibold text-[#334155]">Kode SKU</label>
                  <input
                    type="text"
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    placeholder="LST-007"
                    className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 font-mono text-sm focus:border-[#0F766E] focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1.5 block font-semibold text-[#334155]">Nama Barang</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Contoh: Baterai Alkaline AA (Isi 2) / Buku Tulis 58 Lembar"
                    className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm focus:border-[#0F766E] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block font-semibold text-[#334155]">Kategori</label>
                  <input
                    type="text"
                    list="bustomi-cat-list"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm focus:border-[#0F766E] focus:outline-none"
                  />
                  <datalist id="bustomi-cat-list">
                    {CATEGORY_PRESETS_BY_GROUP[group].map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label className="mb-1.5 block font-semibold text-[#334155]">Merek (Opsional)</label>
                  <input
                    type="text"
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                    placeholder="Contoh: Philips / Sinar Dunia"
                    className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm focus:border-[#0F766E] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block font-semibold text-[#334155]">
                    Harga Modal / Beli (Rp)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={costPrice}
                    onChange={(e) => setCostPrice(e.target.value)}
                    placeholder="11000"
                    className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 font-mono text-sm tabular-nums focus:border-[#0F766E] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block font-semibold text-[#334155]">
                    Harga Jual Satuan (Rp)
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="15000"
                    className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 font-mono text-sm tabular-nums focus:border-[#0F766E] focus:outline-none"
                  />
                </div>

                {parseInt(price, 10) > 0 && (
                  <div className="sm:col-span-2 rounded-lg bg-[#F8FAFC] px-3.5 py-2 text-[11.5px] text-[#475569] tabular-nums">
                    {(() => {
                      const jual = parseInt(price, 10) || 0;
                      const modal = Math.max(0, parseInt(costPrice, 10) || 0);
                      const untung = jual - modal;
                      const margin = jual > 0 ? (untung / jual) * 100 : 0;
                      return (
                        <span>
                          Estimasi keuntungan per {unit || 'pcs'}:{' '}
                          <strong
                            className={`font-mono ${
                              untung >= 0 ? 'text-[#15803D]' : 'text-[#B91C1C]'
                            }`}
                          >
                            {formatRupiah(untung)} ({margin.toFixed(1)}%)
                          </strong>
                        </span>
                      );
                    })()}
                  </div>
                )}

                <div>
                  <label className="mb-1.5 block font-semibold text-[#334155]">Satuan</label>
                  <input
                    type="text"
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    placeholder="pcs / meter / rim / set / box"
                    className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm focus:border-[#0F766E] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block font-semibold text-[#334155]">Stok Awal</label>
                  <input
                    type="number"
                    min="0"
                    value={stock}
                    onChange={(e) => setStock(e.target.value)}
                    className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 font-mono text-sm tabular-nums focus:border-[#0F766E] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block font-semibold text-[#334155]">Batas Stok Menipis</label>
                  <input
                    type="number"
                    min="0"
                    value={minStock}
                    onChange={(e) => setMinStock(e.target.value)}
                    className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 font-mono text-sm tabular-nums focus:border-[#0F766E] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block font-semibold text-[#334155]">
                    Min. Qty Grosir (Opsional)
                  </label>
                  <input
                    type="number"
                    min="2"
                    value={wholesaleMinQty}
                    onChange={(e) => setWholesaleMinQty(e.target.value)}
                    placeholder="Mis. 5"
                    className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 font-mono text-sm tabular-nums focus:border-[#0F766E] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block font-semibold text-[#334155]">
                    Harga Grosir / Satuan (Rp)
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={wholesaleUnitPrice}
                    onChange={(e) => setWholesaleUnitPrice(e.target.value)}
                    placeholder="Mis. 13500"
                    className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 font-mono text-sm tabular-nums focus:border-[#0F766E] focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1.5 block font-semibold text-[#334155]">
                    Spesifikasi Singkat
                  </label>
                  <input
                    type="text"
                    value={specs}
                    onChange={(e) => setSpecs(e.target.value)}
                    placeholder="Contoh: 9 Watt · Fitting E27 · Cahaya Putih"
                    className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm focus:border-[#0F766E] focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1.5 block font-semibold text-[#334155]">
                    Deskripsi Barang
                  </label>
                  <textarea
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Jelaskan kegunaan, keunggulan, atau isi per kemasan..."
                    className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm focus:border-[#0F766E] focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2 rounded-lg border border-[#ECEFF3] bg-[#FAFBFD] p-4 space-y-3">
                  <span className="block font-semibold text-[#334155]">Foto Produk</span>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={uploadingPhoto}
                      onClick={() => productPhotoInputRef.current?.click()}
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#0F766E] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#115E59] disabled:opacity-60 cursor-pointer"
                    >
                      <ImagePlus className="h-3.5 w-3.5" />
                      {uploadingPhoto ? 'Memproses...' : 'Unggah Foto'}
                    </button>
                    <input
                      ref={productPhotoInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleProductPhotoUpload}
                      className="hidden"
                    />
                    <input
                      type="text"
                      value={imageUrl.startsWith('data:') ? '' : imageUrl}
                      onChange={(e) => {
                        setImageUrl(e.target.value);
                        setPhotoError(null);
                        setPreviewImgFailed(false);
                      }}
                      placeholder="Atau tempel tautan gambar (https://...)"
                      className="min-w-[200px] flex-1 rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs focus:border-[#0F766E] focus:outline-none"
                    />
                  </div>
                  {imageUrl.startsWith('data:') && (
                    <p className="text-[11px] text-[#15803D]">
                      Foto dari perangkat dipilih dan dikompresi otomatis.
                    </p>
                  )}
                  {photoError && (
                    <p role="alert" className="text-[11px] font-medium text-[#B91C1C]">
                      {photoError}
                    </p>
                  )}
                  <div>
                    <span className="mb-1.5 block text-[11px] text-[#64748B]">
                      Atau pilih foto bawaan:
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {IMAGE_CHOICES.map((ch) => (
                        <button
                          key={ch.label}
                          type="button"
                          onClick={() => {
                            setImageUrl(ch.url);
                            setPhotoError(null);
                            setPreviewImgFailed(false);
                          }}
                          className={`rounded-md border px-2.5 py-1.5 text-[11.5px] font-medium cursor-pointer ${
                            imageUrl === ch.url
                              ? 'border-[#0F766E] bg-[#0F766E]/[0.08] text-[#0F766E]'
                              : 'border-[#CBD5E1] bg-white text-[#475569] hover:text-[#111827]'
                          }`}
                        >
                          {ch.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className="flex cursor-pointer items-center gap-2 text-sm text-[#334155] select-none">
                    <input
                      type="checkbox"
                      checked={featured}
                      onChange={(e) => setFeatured(e.target.checked)}
                      className="h-4 w-4 rounded border-[#CBD5E1] accent-[#0F766E]"
                    />
                    Tampilkan di bagian Produk Pilihan pada halaman Beranda
                  </label>
                </div>
              </div>

              {formError && (
                <p
                  role="alert"
                  className="rounded-lg bg-[#FEF2F2] px-3 py-2 text-xs font-medium text-[#B91C1C]"
                >
                  {formError}
                </p>
              )}

              <div className="flex items-center justify-end gap-2 border-t border-[#ECEFF3] pt-4">
                <button
                  type="button"
                  onClick={() => resetForm(group)}
                  className="inline-flex min-h-[40px] items-center rounded-lg border border-[#CBD5E1] bg-white px-4 py-2 text-xs font-medium text-[#334155] hover:bg-[#F8FAFC] cursor-pointer"
                >
                  Kosongkan Form
                </button>
                <button
                  type="submit"
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#0F766E] px-5 py-2 text-xs font-semibold text-white hover:bg-[#115E59] cursor-pointer"
                >
                  <Check className="h-4 w-4" />
                  {editingId ? 'Simpan Perubahan' : 'Tambahkan ke Katalog'}
                </button>
              </div>
            </form>

            {/* Live Card Preview */}
            <aside className="rounded-xl border border-[#E2E6EC] bg-white p-5 lg:sticky lg:top-20">
              <p className="mb-3 text-xs font-semibold text-[#526071]">Pratinjau Kartu Barang</p>
              <div className="overflow-hidden rounded-xl border border-[#E2E6EC]">
                <div className="aspect-[4/3] bg-[#F1F3F5]">
                  {imageUrl && !previewImgFailed ? (
                    <img
                      src={imageUrl}
                      alt="Pratinjau"
                      referrerPolicy="no-referrer"
                      onError={() => setPreviewImgFailed(true)}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-xs text-[#94A3B8]">
                      Tanpa Foto
                    </div>
                  )}
                </div>
                <div className="p-4">
                  <p className="text-[11px] text-[#64748B]">
                    {group} · {category || 'Kategori'}
                  </p>
                  <h3 className="mt-1 text-sm font-semibold text-[#111827] line-clamp-2">
                    {name.trim() || 'Nama barang akan muncul di sini'}
                  </h3>
                  <p className="mt-1.5 font-mono text-sm font-bold text-[#111827] tabular-nums">
                    {formatRupiah(parseInt(price, 10) || 0)}
                    <span className="font-sans text-xs font-normal text-[#64748B]">
                      {' '}
                      / {unit || 'pcs'}
                    </span>
                  </p>
                  {parseInt(price, 10) > 0 && (
                    <p className="mt-0.5 text-[11px] text-[#526071] tabular-nums">
                      Modal {formatRupiah(Math.max(0, parseInt(costPrice, 10) || 0))} · Untung{' '}
                      <span
                        className={
                          (parseInt(price, 10) || 0) - Math.max(0, parseInt(costPrice, 10) || 0) >= 0
                            ? 'font-semibold text-[#15803D]'
                            : 'font-semibold text-[#B91C1C]'
                        }
                      >
                        {formatRupiah(
                          (parseInt(price, 10) || 0) - Math.max(0, parseInt(costPrice, 10) || 0),
                        )}
                      </span>
                    </p>
                  )}
                  {parseInt(wholesaleMinQty, 10) >= 2 && parseInt(wholesaleUnitPrice, 10) > 0 && (
                    <p className="mt-0.5 text-[11px] text-[#15803D] tabular-nums">
                      Grosir ≥{wholesaleMinQty}: {formatRupiah(parseInt(wholesaleUnitPrice, 10))}
                    </p>
                  )}
                </div>
              </div>
              <p className="mt-3 text-[11px] leading-relaxed text-[#64748B]">
                Tips: Gunakan tombol <strong>Template CSV</strong> di kanan atas bila ingin
                memasukkan puluhan barang sekaligus dari Excel.
              </p>
            </aside>
          </div>
        </div>
      )}

      {/* TAB 2: Full Product & Stock Table */}
      {subTab === 'daftar' && (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama barang, kategori, atau SKU..."
                className="w-full rounded-lg border border-[#CBD5E1] bg-white py-2 pl-9 pr-3 text-sm focus:border-[#0F766E] focus:outline-none"
              />
            </div>
            <select
              value={groupFilter}
              onChange={(e) => setGroupFilter(e.target.value as 'Semua' | StoreGroup)}
              className="min-h-[40px] rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-medium focus:border-[#0F766E] focus:outline-none"
            >
              <option value="Semua">Semua Grup</option>
              <option value="Listrik">Listrik</option>
              <option value="ATK">ATK</option>
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'Semua' | StockStatus)}
              className="min-h-[40px] rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-medium focus:border-[#0F766E] focus:outline-none"
            >
              <option value="Semua">Semua Status</option>
              <option value="Tersedia">Tersedia</option>
              <option value="Menipis">Menipis</option>
              <option value="Habis">Habis</option>
            </select>
          </div>

          <div className="overflow-x-auto rounded-xl border border-[#E2E6EC] bg-white">
            <table className="w-full min-w-[780px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#E2E6EC] bg-[#FAFBFD] text-[#64748B]">
                  <th className="px-4 py-3 font-medium">SKU</th>
                  <th className="px-4 py-3 font-medium">Nama Barang</th>
                  <th className="px-4 py-3 font-medium">Grup / Kategori</th>
                  <th className="px-4 py-3 text-right font-medium">Modal</th>
                  <th className="px-4 py-3 text-right font-medium">Harga Jual</th>
                  <th className="px-4 py-3 text-right font-medium">Stok</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 text-right font-medium">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEFF3] tabular-nums">
                {filteredList.map((p) => {
                  const status = getStockStatus(p);
                  const unitProfit = p.price - (p.costPrice ?? 0);
                  return (
                    <tr key={p.id} className="hover:bg-[#FAFBFD]">
                      <td className="px-4 py-3 font-mono text-[#475569]">{p.sku}</td>
                      <td className="px-4 py-3 font-medium text-[#111827]">{p.name}</td>
                      <td className="px-4 py-3 text-[#526071]">
                        {p.group} · {p.category}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-[#526071]">
                        {formatRupiah(p.costPrice ?? 0)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-semibold text-[#111827]">
                        {formatRupiah(p.price)}
                        <p
                          className={`font-sans text-[10.5px] font-medium ${
                            unitProfit >= 0 ? 'text-[#15803D]' : 'text-[#B91C1C]'
                          }`}
                        >
                          Untung {formatRupiah(unitProfit)}
                        </p>
                        {p.wholesaleMinQty && p.wholesaleUnitPrice && (
                          <p className="font-sans text-[10.5px] font-normal text-[#15803D]">
                            ≥{p.wholesaleMinQty}: {formatRupiah(p.wholesaleUnitPrice)}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-semibold text-[#111827]">
                        {p.stock}{' '}
                        <span className="font-sans font-normal text-[#64748B]">{p.unit}</span>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={
                            status === 'Habis'
                              ? 'font-semibold text-[#B91C1C]'
                              : status === 'Menipis'
                                ? 'font-semibold text-[#B45309]'
                                : 'font-medium text-[#15803D]'
                          }
                        >
                          {status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => {
                              setRestockTarget(p);
                              setRestockQty('10');
                            }}
                            className="font-medium text-[#0F766E] hover:underline cursor-pointer"
                          >
                            Restok
                          </button>
                          <button
                            type="button"
                            onClick={() => handleStartEdit(p)}
                            className="inline-flex items-center gap-1 font-medium text-[#334155] hover:text-[#111827] cursor-pointer"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(p)}
                            className="text-[#94A3B8] hover:text-[#B91C1C] cursor-pointer"
                            aria-label={`Hapus ${p.name}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: Incoming Orders History */}
      {subTab === 'pesanan' && (
        <div className="space-y-4">
          {orders.length === 0 ? (
            <div className="rounded-xl border border-[#E2E6EC] bg-white p-12 text-center">
              <p className="text-sm font-medium text-[#334155]">Belum ada pesanan masuk.</p>
              <p className="mt-1 text-xs text-[#64748B]">
                Pesanan yang disimpan dari keranjang belanja akan muncul di sini.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-[#E2E6EC] bg-white">
              <table className="w-full min-w-[720px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E2E6EC] bg-[#FAFBFD] text-[#64748B]">
                    <th className="px-4 py-3 font-medium">No. Pesanan</th>
                    <th className="px-4 py-3 font-medium">Pembeli</th>
                    <th className="px-4 py-3 font-medium">Metode</th>
                    <th className="px-4 py-3 text-right font-medium">Total</th>
                    <th className="px-4 py-3 text-right font-medium">Keuntungan</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 text-right font-medium">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECEFF3] tabular-nums">
                  {orders.map((ord) => {
                    const ordCost = Number.isFinite(ord.totalCost)
                      ? ord.totalCost
                      : ord.items.reduce((s, it) => s + (it.lineCost || 0), 0);
                    const ordProfit = Number.isFinite(ord.totalProfit)
                      ? ord.totalProfit
                      : ord.total - ordCost;
                    return (
                    <tr key={ord.id} className="hover:bg-[#FAFBFD]">
                      <td className="px-4 py-3">
                        <p className="font-mono font-semibold text-[#111827]">
                          {ord.invoiceNumber}
                        </p>
                        <p className="text-[11px] text-[#64748B]">
                          {formatDateTimeID(ord.createdAt)}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-[#111827]">{ord.customerName}</p>
                        <p className="text-[11px] text-[#64748B]">
                          {ord.items.length} item{ord.customerPhone ? ` · ${ord.customerPhone}` : ''}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-[#475569]">{ord.paymentMethod}</td>
                      <td className="px-4 py-3 text-right font-mono font-semibold text-[#111827]">
                        {formatRupiah(ord.total)}
                      </td>
                      <td
                        className={`px-4 py-3 text-right font-mono font-semibold ${
                          ord.status === 'Dibatalkan'
                            ? 'text-[#94A3B8] line-through'
                            : ordProfit >= 0
                              ? 'text-[#15803D]'
                              : 'text-[#B91C1C]'
                        }`}
                      >
                        {formatRupiah(ordProfit)}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={
                            ord.status === 'Selesai'
                              ? 'font-semibold text-[#15803D]'
                              : ord.status === 'Dibatalkan'
                                ? 'font-semibold text-[#B91C1C]'
                                : 'font-semibold text-[#B45309]'
                          }
                        >
                          {ord.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {ord.status === 'Diproses' && (
                          <div className="inline-flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() => onUpdateOrderStatus(ord.id, 'Selesai')}
                              className="font-medium text-[#15803D] hover:underline cursor-pointer"
                            >
                              Selesai
                            </button>
                            <button
                              type="button"
                              onClick={() => onUpdateOrderStatus(ord.id, 'Dibatalkan')}
                              className="font-medium text-[#B91C1C] hover:underline cursor-pointer"
                            >
                              Batal
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Restock Modal */}
      {restockTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleConfirmRestock}
            className="w-full max-w-xs rounded-xl border border-[#E2E6EC] bg-white p-5 shadow-xl"
          >
            <h3 className="text-sm font-semibold text-[#111827]">Restok Barang</h3>
            <p className="mt-1 text-xs text-[#526071]">
              {restockTarget.name} (saat ini: {restockTarget.stock} {restockTarget.unit})
            </p>
            <input
              type="number"
              min="1"
              required
              autoFocus
              value={restockQty}
              onChange={(e) => setRestockQty(e.target.value)}
              className="mt-3 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 font-mono text-sm tabular-nums focus:border-[#0F766E] focus:outline-none"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRestockTarget(null)}
                className="rounded-lg border border-[#D4DAE3] px-3 py-2 text-xs font-medium text-[#334155] cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#0F766E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#115E59] cursor-pointer"
              >
                Tambah Stok
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Confirm */}
      {deleteTarget && (
        <ConfirmDialog
          title="Hapus Barang?"
          description={`Barang "${deleteTarget.name}" (${deleteTarget.sku}) akan dihapus dari katalog toko.`}
          confirmLabel="Hapus"
          onConfirm={() => {
            onDeleteProduct(deleteTarget.id);
            setDeleteTarget(null);
          }}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </section>
  );
}
