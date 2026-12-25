import { useEffect, useState } from 'react';
import { ArrowRight, Clock, MapPin, MessageCircle, PlusSquare } from 'lucide-react';
import { STORE_IMAGES } from '../data/bustomiData';
import { Product, StoreGroup, StoreProfile } from '../types';
import { ProductCard } from './ProductCard';

interface HomeViewProps {
  storeProfile: StoreProfile;
  products: Product[];
  reservedMap: Record<string, number>;
  isOwner: boolean;
  onOpenCatalog: (group?: 'Semua' | StoreGroup) => void;
  onOpenManage: () => void;
  onOpenDetail: (product: Product) => void;
  onAddToCart: (product: Product) => void;
}

export function HomeView({
  storeProfile,
  products,
  reservedMap,
  isOwner,
  onOpenCatalog,
  onOpenManage,
  onOpenDetail,
  onAddToCart,
}: HomeViewProps) {
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const heroSrc = storeProfile.profileImageUrl?.trim() || STORE_IMAGES.hero;

  useEffect(() => {
    setHeroImgFailed(false);
  }, [heroSrc]);

  const featuredProducts = products.filter((p) => p.featured).slice(0, 6);
  const displayFeatured = featuredProducts.length > 0 ? featuredProducts : products.slice(0, 6);

  const listrikCount = products.filter((p) => p.group === 'Listrik').length;
  const atkCount = products.filter((p) => p.group === 'ATK').length;

  const waClean = storeProfile.whatsapp.replace(/\D/g, '');
  const waHref = `https://wa.me/${waClean}?text=${encodeURIComponent(
    `Halo ${storeProfile.name}, saya ingin menanyakan ketersediaan barang.`,
  )}`;

  return (
    <div className="space-y-14 pb-14">
      {/* Section 1: Storefront Split Hero */}
      <section className="border-b border-[#E2E6EC] bg-white">
        <div className="mx-auto grid max-w-[1320px] grid-cols-1 items-stretch gap-8 px-4 py-10 sm:px-6 lg:grid-cols-2 lg:gap-12 lg:py-14">
          <div className="flex flex-col justify-center">
            <p className="text-xs font-semibold text-[#0F766E]">
              Kebutuhan Listrik & Alat Tulis Terdekat
            </p>
            <h1 className="mt-2.5 text-[clamp(2rem,3.6vw,3.1rem)] font-bold leading-[1.12] tracking-tight text-[#111827]">
              {storeProfile.name}
            </h1>
            <p className="mt-4 max-w-xl text-[15.5px] leading-relaxed text-[#526071]">
              {storeProfile.tagline}
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onOpenCatalog('Semua')}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#0F766E] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#115E59] whitespace-nowrap cursor-pointer"
              >
                Lihat Semua Produk
                <ArrowRight className="h-4 w-4" />
              </button>
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-5 py-2.5 text-sm font-medium text-[#111827] transition-colors hover:bg-[#F8FAFC] whitespace-nowrap"
              >
                <MessageCircle className="h-4 w-4 text-[#15803D]" />
                Pesan via WhatsApp
              </a>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[#ECEFF3] pt-5 text-xs text-[#526071]">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-[#0F766E]" />
                {storeProfile.openHours}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-[#0F766E]" />
                {storeProfile.address}
              </span>
            </div>
          </div>

          <div className="relative aspect-[16/10] overflow-hidden rounded-xl bg-[#F1F3F5] lg:aspect-auto lg:h-full lg:min-h-[340px]">
            {!heroImgFailed ? (
              <img
                src={heroSrc}
                alt={`Suasana etalase ${storeProfile.name}`}
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#F0FDFA] to-[#E2E8F0] p-8 text-center">
                <p className="font-display text-lg font-semibold text-[#0F766E]">
                  {storeProfile.name}
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Section 2: Quick Category Entry (2 clean blocks) */}
      <section className="mx-auto max-w-[1320px] px-4 sm:px-6">
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <button
            type="button"
            onClick={() => onOpenCatalog('Listrik')}
            className="group flex items-center justify-between rounded-xl border border-[#E2E6EC] bg-white p-6 text-left transition-colors hover:border-[#0F766E] cursor-pointer"
          >
            <div>
              <p className="text-xs text-[#64748B] tabular-nums">{listrikCount} produk</p>
              <h2 className="mt-1 text-xl font-bold text-[#111827] group-hover:text-[#0F766E]">
                Peralatan Listrik
              </h2>
              <p className="mt-1 text-sm text-[#526071]">
                Lampu LED, stop kontak, saklar, kabel meteran, dan isolasi listrik.
              </p>
            </div>
            <ArrowRight className="ml-4 h-5 w-5 shrink-0 text-[#0F766E] transition-transform group-hover:translate-x-1" />
          </button>

          <button
            type="button"
            onClick={() => onOpenCatalog('ATK')}
            className="group flex items-center justify-between rounded-xl border border-[#E2E6EC] bg-white p-6 text-left transition-colors hover:border-[#0F766E] cursor-pointer"
          >
            <div>
              <p className="text-xs text-[#64748B] tabular-nums">{atkCount} produk</p>
              <h2 className="mt-1 text-xl font-bold text-[#111827] group-hover:text-[#0F766E]">
                Alat Tulis Kantor & Sekolah
              </h2>
              <p className="mt-1 text-sm text-[#526071]">
                Buku catatan, kertas HVS, pulpen gel, stapler, gunting, dan stabilo.
              </p>
            </div>
            <ArrowRight className="ml-4 h-5 w-5 shrink-0 text-[#0F766E] transition-transform group-hover:translate-x-1" />
          </button>
        </div>
      </section>

      {/* Section 3: Featured Products Grid */}
      <section className="mx-auto max-w-[1320px] px-4 sm:px-6">
        <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-[#111827]">Produk Pilihan</h2>
            <p className="mt-1 text-sm text-[#526071]">
              Barang yang paling sering dicari pelanggan dengan stok siap diambil.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenCatalog('Semua')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F766E] hover:underline whitespace-nowrap cursor-pointer"
          >
            Jelajahi semua ({products.length})
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {displayFeatured.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              reservedQty={reservedMap[product.id] ?? 0}
              onOpenDetail={onOpenDetail}
              onAddToCart={onAddToCart}
            />
          ))}
        </div>
      </section>

      {/* Section 4: Store Story + Quick Owner Action (Owner only) */}
      <section className="mx-auto max-w-[1320px] px-4 sm:px-6">
        <div
          className={`grid grid-cols-1 gap-8 rounded-xl border border-[#E2E6EC] bg-white p-6 sm:p-8 ${
            isOwner ? 'lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]' : ''
          }`}
        >
          <div>
            <h2 className="text-xl font-bold text-[#111827]">Melayani Cepat, Harga Jujur</h2>
            <p className="mt-2.5 text-sm leading-relaxed text-[#526071]">{storeProfile.about}</p>
            <ul className="mt-4 grid grid-cols-1 gap-2 text-sm text-[#334155] sm:grid-cols-2">
              {storeProfile.services.map((svc) => (
                <li key={svc} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#0F766E]" />
                  <span>{svc}</span>
                </li>
              ))}
            </ul>
          </div>

          {isOwner && (
            <div className="flex flex-col justify-between rounded-lg border border-[#ECEFF3] bg-[#FAFBFD] p-6">
              <div>
                <h3 className="text-base font-semibold text-[#111827]">Untuk Pemilik Warung</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#526071]">
                  Tambahkan barang listrik atau ATK baru dengan cepat memakai template siap isi,
                  ubah harga modal &amp; jual, pantau stok menipis, atau impor lewat file CSV.
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenManage}
                className="mt-5 inline-flex min-h-[40px] w-fit items-center gap-2 rounded-lg bg-[#111827] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1F2937] whitespace-nowrap cursor-pointer"
              >
                <PlusSquare className="h-4 w-4" />
                Buka Kelola Barang
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
