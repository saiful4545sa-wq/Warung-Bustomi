import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Clock,
  ImagePlus,
  MapPin,
  MessageCircle,
  Pencil,
  Phone,
  RotateCcw,
} from 'lucide-react';
import { DEFAULT_STORE_PROFILE, STORE_FAQS, STORE_IMAGES } from '../data/bustomiData';
import { StoreProfile } from '../types';
import { readAndCompressImageFile } from '../utils/image';
import { PWAInstallButton } from './PWAInstallButton';

interface AboutContactViewProps {
  profile: StoreProfile;
  isOwner: boolean;
  onSaveProfile: (next: StoreProfile) => void;
  onNotify: (msg: string) => void;
}

export function AboutContactView({
  profile,
  isOwner,
  onSaveProfile,
  onNotify,
}: AboutContactViewProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<StoreProfile>(profile);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);
  const [previewFailed, setPreviewFailed] = useState(false);
  const [cardImgFailed, setCardImgFailed] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const activePhotoUrl = profile.profileImageUrl?.trim() || STORE_IMAGES.hero;
  const draftPhotoUrl = draft.profileImageUrl?.trim() || '';

  useEffect(() => {
    setCardImgFailed(false);
  }, [activePhotoUrl]);

  useEffect(() => {
    setPreviewFailed(false);
  }, [draftPhotoUrl]);

  const waHref = `https://wa.me/${profile.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(
    `Halo ${profile.name}, saya ingin bertanya mengenai produk atau ketersediaan stok.`,
  )}`;

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setImageError(null);
    setUploadingImage(true);
    try {
      const dataUrl = await readAndCompressImageFile(file, 1024, 0.82);
      setDraft((prev) => ({ ...prev, profileImageUrl: dataUrl }));
      setPreviewFailed(false);
    } catch (err) {
      setImageError(
        err instanceof Error ? err.message : 'Gagal memproses gambar. Coba foto lain.',
      );
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.name.trim()) {
      onNotify('Nama warung tidak boleh kosong.');
      return;
    }
    const nextPhoto = draft.profileImageUrl?.trim() || STORE_IMAGES.hero;
    onSaveProfile({
      ...draft,
      name: draft.name.trim(),
      tagline: draft.tagline.trim(),
      address: draft.address.trim(),
      phone: draft.phone.trim(),
      whatsapp: draft.whatsapp.replace(/\D/g, '') || profile.whatsapp,
      openHours: draft.openHours.trim(),
      about: draft.about.trim(),
      profileImageUrl: nextPhoto,
    });
    setEditing(false);
    setImageError(null);
    onNotify('Profil warung berhasil diperbarui.');
  };

  return (
    <section className="mx-auto max-w-[1320px] space-y-10 px-4 py-8 sm:px-6 lg:py-10">
      <div className="flex flex-col justify-between gap-4 border-b border-[#E2E6EC] pb-5 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#111827] sm:text-3xl">
            Tentang & Kontak Toko
          </h1>
          <p className="mt-1 text-sm text-[#526071]">
            Informasi lokasi, jam operasional, layanan, dan tanya jawab seputar {profile.name}.
          </p>
        </div>
        {isOwner && (
          <button
            type="button"
            onClick={() => {
              setDraft(profile);
              setImageError(null);
              setEditing((v) => !v);
            }}
            className="inline-flex min-h-[38px] w-fit items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-4 py-2 text-xs font-medium text-[#111827] hover:bg-[#F8FAFC] cursor-pointer"
          >
            <Pencil className="h-3.5 w-3.5" />
            {editing ? 'Tutup Edit' : 'Edit Profil Warung'}
          </button>
        )}
      </div>

      {isOwner && editing ? (
        <form
          onSubmit={handleSave}
          className="grid grid-cols-1 gap-4 rounded-xl border border-[#E2E6EC] bg-white p-6 text-xs sm:grid-cols-2"
        >
          {/* Gambar Profil Warung */}
          <div className="sm:col-span-2 rounded-lg border border-[#ECEFF3] bg-[#FAFBFD] p-4">
            <label className="mb-2.5 block font-semibold text-[#334155]">
              Gambar Profil Warung
            </label>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <div className="relative h-24 w-36 shrink-0 overflow-hidden rounded-lg border border-[#E2E6EC] bg-[#F1F3F5]">
                {draftPhotoUrl && !previewFailed ? (
                  <img
                    src={draftPhotoUrl}
                    alt="Pratinjau profil warung"
                    referrerPolicy="no-referrer"
                    onError={() => setPreviewFailed(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center px-2 text-center text-[11px] text-[#64748B]">
                    Tidak ada foto
                  </div>
                )}
              </div>

              <div className="flex-1 space-y-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={uploadingImage}
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#0F766E] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#115E59] disabled:opacity-60 cursor-pointer"
                  >
                    <ImagePlus className="h-3.5 w-3.5" />
                    {uploadingImage ? 'Memproses...' : 'Unggah Foto'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDraft((prev) => ({ ...prev, profileImageUrl: STORE_IMAGES.hero }));
                      setImageError(null);
                      setPreviewFailed(false);
                    }}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-medium text-[#334155] hover:bg-[#F8FAFC] cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Foto Bawaan
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                </div>
                <div>
                  <input
                    type="text"
                    value={
                      draft.profileImageUrl?.startsWith('data:')
                        ? ''
                        : (draft.profileImageUrl ?? '')
                    }
                    onChange={(e) => {
                      setDraft({ ...draft, profileImageUrl: e.target.value });
                      setImageError(null);
                    }}
                    placeholder="Atau tempel tautan gambar (https://...)"
                    className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs focus:border-[#0F766E] focus:outline-none"
                  />
                  {draft.profileImageUrl?.startsWith('data:') && (
                    <p className="mt-1 text-[11px] text-[#15803D]">
                      Foto dari perangkat dipilih dan dikompresi otomatis.
                    </p>
                  )}
                </div>
                {imageError && (
                  <p role="alert" className="text-[11.5px] font-medium text-[#B91C1C]">
                    {imageError}
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1 block font-semibold text-[#334155]">Nama Warung</label>
            <input
              type="text"
              required
              value={draft.name}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm focus:border-[#0F766E] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block font-semibold text-[#334155]">Alamat</label>
            <input
              type="text"
              value={draft.address}
              onChange={(e) => setDraft({ ...draft, address: e.target.value })}
              className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm focus:border-[#0F766E] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block font-semibold text-[#334155]">Jam Buka</label>
            <input
              type="text"
              value={draft.openHours}
              onChange={(e) => setDraft({ ...draft, openHours: e.target.value })}
              placeholder="Senin – Minggu · 07.00 – 21.00 WIB"
              className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm focus:border-[#0F766E] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block font-semibold text-[#334155]">Nomor Telepon Tampil</label>
            <input
              type="text"
              value={draft.phone}
              onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
              className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm focus:border-[#0F766E] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block font-semibold text-[#334155]">
              Nomor WhatsApp (awalan 62)
            </label>
            <input
              type="text"
              value={draft.whatsapp}
              onChange={(e) => setDraft({ ...draft, whatsapp: e.target.value })}
              placeholder="6281234567890"
              className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 font-mono text-sm focus:border-[#0F766E] focus:outline-none"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block font-semibold text-[#334155]">Slogan / Tagline</label>
            <input
              type="text"
              value={draft.tagline}
              onChange={(e) => setDraft({ ...draft, tagline: e.target.value })}
              className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm focus:border-[#0F766E] focus:outline-none"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block font-semibold text-[#334155]">Cerita Singkat Toko</label>
            <textarea
              rows={3}
              value={draft.about}
              onChange={(e) => setDraft({ ...draft, about: e.target.value })}
              className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm focus:border-[#0F766E] focus:outline-none"
            />
          </div>
          <div className="flex items-center justify-between pt-2 sm:col-span-2">
            <button
              type="button"
              onClick={() => {
                setDraft(DEFAULT_STORE_PROFILE);
                setImageError(null);
              }}
              className="text-xs font-medium text-[#526071] hover:text-[#111827] cursor-pointer"
            >
              Reset ke Bawaan
            </button>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="rounded-lg border border-[#CBD5E1] px-4 py-2 text-xs font-medium text-[#334155] cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={uploadingImage}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F766E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#115E59] disabled:opacity-60 cursor-pointer"
              >
                <Check className="h-3.5 w-3.5" />
                Simpan Profil
              </button>
            </div>
          </div>
        </form>
      ) : null}

      {/* Info Grid */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        <div className="space-y-6 rounded-xl border border-[#E2E6EC] bg-white p-6">
          <div className="aspect-[16/9] w-full overflow-hidden rounded-lg bg-[#F1F3F5]">
            {!cardImgFailed ? (
              <img
                src={activePhotoUrl}
                alt={`Foto ${profile.name}`}
                referrerPolicy="no-referrer"
                onError={() => setCardImgFailed(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-sm font-semibold text-[#64748B]">
                {profile.name}
              </div>
            )}
          </div>
          <div>
            <h2 className="text-lg font-bold text-[#111827]">{profile.name}</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#475569]">{profile.about}</p>
          </div>

          <dl className="space-y-3 border-t border-[#ECEFF3] pt-4 text-sm">
            <div className="flex items-start gap-3">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#0F766E]" />
              <div>
                <dt className="text-xs font-semibold text-[#64748B]">Alamat</dt>
                <dd className="text-[#111827]">{profile.address}</dd>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#0F766E]" />
              <div>
                <dt className="text-xs font-semibold text-[#64748B]">Jam Operasional</dt>
                <dd className="text-[#111827]">{profile.openHours}</dd>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#0F766E]" />
              <div>
                <dt className="text-xs font-semibold text-[#64748B]">Telepon / WhatsApp</dt>
                <dd className="font-mono text-[#111827] tabular-nums">{profile.phone}</dd>
              </div>
            </div>
          </dl>

          <div className="flex flex-wrap items-center gap-3 border-t border-[#ECEFF3] pt-4">
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#0F766E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#115E59]"
            >
              <MessageCircle className="h-4 w-4" />
              Chat WhatsApp Toko
            </a>
            <PWAInstallButton variant="inline" />
          </div>
        </div>

        {/* FAQ Section */}
        <div className="rounded-xl border border-[#E2E6EC] bg-white p-6">
          <h2 className="mb-4 text-lg font-bold text-[#111827]">Pertanyaan Umum</h2>
          <div className="divide-y divide-[#ECEFF3]">
            {STORE_FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className="py-3.5 first:pt-0 last:pb-0">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-3 text-left text-sm font-semibold text-[#111827] cursor-pointer"
                  >
                    <span>{item.q}</span>
                    <span className="text-base font-normal text-[#64748B]">
                      {isOpen ? '−' : '+'}
                    </span>
                  </button>
                  {isOpen && (
                    <p className="mt-2 text-sm leading-relaxed text-[#526071]">{item.a}</p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
