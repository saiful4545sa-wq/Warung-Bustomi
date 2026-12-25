import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 left-5 z-50 inline-flex items-center gap-2 rounded-lg border border-[#F59E0B]/40 bg-[#FFFBEB] px-3.5 py-2 text-xs font-medium text-[#92400E] shadow-md"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0 text-[#B45309]" />
      <span>Mode Offline — Data tetap tersimpan lokal di perangkat.</span>
    </div>
  );
}
