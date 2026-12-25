import { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'inline' | 'compact';
  onInstalled?: () => void;
}

export function PWAInstallButton({
  variant = 'inline',
  onInstalled,
}: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, isAndroid, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  // Hide completely when already running as an installed standalone PWA
  if (isInstalled) {
    return null;
  }

  const handleInstallClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted && onInstalled) {
        onInstalled();
      }
      return;
    }
    setShowGuide(true);
  };

  // Chromium / Android / Desktop direct install flow
  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={handleInstallClick}
        className={
          variant === 'compact'
            ? 'inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F766E] hover:underline whitespace-nowrap shrink-0 cursor-pointer'
            : 'inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg border border-[#0F766E] bg-[#0F766E]/[0.06] px-3.5 py-2 text-xs font-semibold text-[#0F766E] transition-colors hover:bg-[#0F766E]/[0.12] whitespace-nowrap shrink-0 cursor-pointer'
        }
      >
        <Download className="h-3.5 w-3.5" />
        Install Aplikasi
      </button>
    );
  }

  // Guided install fallback (iOS Safari or Android Chrome before prompt fires)
  if (isIOS || isAndroid || variant === 'inline') {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowGuide(true)}
          className={
            variant === 'compact'
              ? 'inline-flex items-center gap-1.5 text-xs font-medium text-[#0F766E] hover:underline whitespace-nowrap shrink-0 cursor-pointer'
              : 'inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg border border-[#D4DAE3] bg-white px-3.5 py-2 text-xs font-medium text-[#111827] transition-colors hover:bg-[#F8FAFC] whitespace-nowrap shrink-0 cursor-pointer'
          }
        >
          <Smartphone className="h-3.5 w-3.5 text-[#0F766E]" />
          {isIOS ? 'Install di iPhone' : 'Install ke Android'}
        </button>

        {showGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="pwa-guide-title"
          >
            <div className="w-full max-w-sm rounded-xl border border-[#E2E6EC] bg-white p-5 shadow-xl">
              <div className="flex items-start justify-between gap-3">
                <h3 id="pwa-guide-title" className="text-base font-semibold text-[#111827]">
                  {isIOS ? 'Pasang di iPhone / iPad' : 'Pasang di Android / Desktop'}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  className="rounded-md p-1 text-[#64748B] hover:bg-[#F1F4F7] hover:text-[#111827] cursor-pointer"
                  aria-label="Tutup panduan"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {isIOS ? (
                <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-relaxed text-[#475569]">
                  <li>
                    Ketuk tombol <strong className="text-[#111827]">Bagikan (Share)</strong> di
                    Safari.
                  </li>
                  <li>
                    Gulir ke bawah lalu pilih{' '}
                    <strong className="text-[#111827]">Tambahkan ke Layar Utama</strong>.
                  </li>
                  <li>
                    Ketuk <strong className="text-[#111827]">Tambah</strong> untuk membuat ikon
                    aplikasi.
                  </li>
                </ol>
              ) : (
                <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-relaxed text-[#475569]">
                  <li>Buka tautan aplikasi ini di Google Chrome.</li>
                  <li>
                    Ketuk ikon <strong className="text-[#111827]">menu titik tiga (⋮)</strong> di
                    pojok kanan atas.
                  </li>
                  <li>
                    Pilih <strong className="text-[#111827]">Install aplikasi</strong> atau{' '}
                    <strong className="text-[#111827]">Tambahkan ke layar utama</strong>.
                  </li>
                </ol>
              )}

              <p className="mt-3 rounded-lg bg-[#F0FDFA] px-3 py-2 text-xs text-[#115E59]">
                Setelah terpasang, aplikasi berjalan layar penuh dan tetap bisa dipakai offline.
              </p>

              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="mt-4 w-full rounded-lg bg-[#0F766E] py-2.5 text-xs font-semibold text-white hover:bg-[#115E59] cursor-pointer"
              >
                Mengerti
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
