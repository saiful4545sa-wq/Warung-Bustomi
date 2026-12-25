import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Clock,
  Eye,
  EyeOff,
  Lock,
  MapPin,
  ShoppingBag,
  Store,
} from 'lucide-react';
import { STORE_IMAGES } from '../data/bustomiData';
import { StoreProfile, UserRole } from '../types';
import { hasCustomOwnerPassword, verifyOwnerPassword } from '../utils/auth';

interface LoginGateProps {
  storeProfile: StoreProfile;
  onLogin: (role: UserRole) => void;
}

export function LoginGate({ storeProfile, onLogin }: LoginGateProps) {
  const [selectedRole, setSelectedRole] = useState<'pembeli' | 'pemilik'>('pembeli');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [heroFailed, setHeroFailed] = useState(false);
  const heroSrc = storeProfile.profileImageUrl?.trim() || STORE_IMAGES.hero;

  useEffect(() => {
    setHeroFailed(false);
  }, [heroSrc]);

  const usingDefaultPassword = !hasCustomOwnerPassword();

  const handleOwnerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!password.trim()) {
      setError('Masukkan password pemilik terlebih dahulu.');
      return;
    }
    setSubmitting(true);
    try {
      const ok = await verifyOwnerPassword(password);
      if (!ok) {
        setError('Password pemilik salah. Silakan coba lagi.');
        return;
      }
      setPassword('');
      onLogin('pemilik');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F6F7F9] px-4 py-8 text-[#111827] sm:px-6">
      <div className="grid w-full max-w-[980px] grid-cols-1 overflow-hidden rounded-2xl border border-[#E2E6EC] bg-white lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
        {/* Left: Store Identity Panel */}
        <div className="relative flex flex-col justify-between bg-[#111827] text-white">
          <div className="relative h-52 w-full overflow-hidden lg:h-64">
            {!heroFailed ? (
              <img
                src={heroSrc}
                alt={`Tampilan ${storeProfile.name}`}
                referrerPolicy="no-referrer"
                onError={() => setHeroFailed(true)}
                className="h-full w-full object-cover opacity-80"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-[#0F766E]/30">
                <Store className="h-12 w-12 text-white/80" />
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-[#111827] via-[#111827]/35 to-transparent" />
          </div>

          <div className="flex flex-1 flex-col justify-between gap-6 p-6 sm:p-8 lg:pt-4">
            <div>
              <p className="text-xs font-semibold text-[#5EEAD4]">Selamat Datang</p>
              <h1 className="mt-2 font-display text-2xl font-bold leading-tight tracking-tight sm:text-[1.75rem]">
                {storeProfile.name}
              </h1>
              <p className="mt-2.5 text-sm leading-relaxed text-[#CBD5E1]">
                {storeProfile.tagline}
              </p>
            </div>

            <div className="space-y-2 border-t border-white/10 pt-4 text-xs text-[#CBD5E1]">
              <p className="flex items-start gap-2">
                <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#5EEAD4]" />
                <span>{storeProfile.openHours}</span>
              </p>
              <p className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#5EEAD4]" />
                <span>{storeProfile.address}</span>
              </p>
            </div>
          </div>
        </div>

        {/* Right: Role Selection & Login Form */}
        <div className="flex flex-col justify-center p-6 sm:p-8 lg:p-10">
          <div>
            <h2 className="font-display text-xl font-bold tracking-tight text-[#111827]">
              Pilih Akses Masuk
            </h2>
            <p className="mt-1 text-sm text-[#526071]">
              Masuk sebagai pembeli untuk berbelanja, atau sebagai pemilik untuk akses penuh &amp; laporan keuntungan.
            </p>
          </div>

          {/* Role Toggle Cards */}
          <div className="mt-6 space-y-3" role="radiogroup" aria-label="Pilih peran login">
            <button
              type="button"
              role="radio"
              aria-checked={selectedRole === 'pembeli'}
              onClick={() => {
                setSelectedRole('pembeli');
                setError(null);
              }}
              className={`flex w-full items-start gap-3.5 rounded-xl border p-4 text-left transition-colors cursor-pointer ${
                selectedRole === 'pembeli'
                  ? 'border-[#0F766E] bg-[#0F766E]/[0.05]'
                  : 'border-[#E2E6EC] bg-white hover:border-[#CBD5E1]'
              }`}
            >
              <div
                className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                  selectedRole === 'pembeli'
                    ? 'bg-[#0F766E] text-white'
                    : 'bg-[#F1F5F9] text-[#475569]'
                }`}
              >
                <ShoppingBag className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-[#111827]">Pembeli</p>
                <p className="mt-0.5 text-xs leading-relaxed text-[#526071]">
                  Tanpa password. Lihat katalog, detail barang, keranjang, dan pesan lewat WhatsApp.
                </p>
              </div>
            </button>

            <button
              type="button"
              role="radio"
              aria-checked={selectedRole === 'pemilik'}
              onClick={() => {
                setSelectedRole('pemilik');
                setError(null);
              }}
              className={`flex w-full items-start gap-3.5 rounded-xl border p-4 text-left transition-colors cursor-pointer ${
                selectedRole === 'pemilik'
                  ? 'border-[#0F766E] bg-[#0F766E]/[0.05]'
                  : 'border-[#E2E6EC] bg-white hover:border-[#CBD5E1]'
              }`}
            >
              <div
                className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                  selectedRole === 'pemilik'
                    ? 'bg-[#111827] text-white'
                    : 'bg-[#F1F5F9] text-[#475569]'
                }`}
              >
                <Lock className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-[#111827]">Pemilik Warung</p>
                <p className="mt-0.5 text-xs leading-relaxed text-[#526071]">
                  Pakai password. Akses penuh kelola barang, stok, pesanan, dan laporan penjualan &amp; keuntungan harian.
                </p>
              </div>
            </button>
          </div>

          {/* Action Area */}
          {selectedRole === 'pembeli' ? (
            <div className="mt-6">
              <button
                type="button"
                onClick={() => onLogin('pembeli')}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#0F766E] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#115E59] cursor-pointer"
              >
                Masuk sebagai Pembeli
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <form onSubmit={handleOwnerSubmit} className="mt-6 space-y-3">
              <div>
                <label
                  htmlFor="owner-password-input"
                  className="mb-1.5 block text-xs font-semibold text-[#334155]"
                >
                  Password Pemilik
                </label>
                <div className="relative">
                  <input
                    id="owner-password-input"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    autoFocus
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (error) setError(null);
                    }}
                    placeholder="Masukkan password pemilik"
                    className="w-full rounded-lg border border-[#CBD5E1] bg-white py-2.5 pl-3.5 pr-10 text-sm text-[#111827] focus:border-[#0F766E] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-[#64748B] hover:text-[#111827] cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {usingDefaultPassword && (
                  <p className="mt-1.5 text-[11.5px] text-[#64748B]">
                    Password awal: <span className="font-mono font-medium text-[#334155]">bustomi123</span> (dapat diubah di menu Laporan).
                  </p>
                )}
              </div>

              {error && (
                <p
                  role="alert"
                  className="rounded-lg bg-[#FEF2F2] px-3 py-2 text-xs font-medium text-[#B91C1C]"
                >
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#111827] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1F2937] disabled:opacity-60 cursor-pointer"
              >
                {submitting ? 'Memeriksa...' : 'Masuk sebagai Pemilik'}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
