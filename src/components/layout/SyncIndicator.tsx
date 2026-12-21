import { Wifi, WifiOff, RefreshCw } from 'lucide-react';
import { useData } from '../../contexts/DataContext';

export function SyncIndicator() {
  const { isOnline, hasPendingWrites } = useData();

  if (!isOnline) {
    return (
      <span
        className="inline-flex items-center gap-1.5 rounded-lg border border-amber-600/30 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-900 dark:border-amber-400/30 dark:bg-amber-950/60 dark:text-amber-200"
        title="Data disimpan di perangkat dan akan sinkron saat online."
      >
        <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
        Offline
      </span>
    );
  }

  if (hasPendingWrites) {
    return (
      <span
        className="inline-flex items-center gap-1.5 rounded-lg border border-sky-600/30 bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-900 dark:border-sky-400/30 dark:bg-sky-950/60 dark:text-sky-200"
        title="Perubahan sedang disinkronkan ke server."
      >
        <RefreshCw className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
        Sinkron
      </span>
    );
  }

  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-700/20 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-900 dark:border-emerald-400/25 dark:bg-emerald-950/50 dark:text-emerald-200"
      title="Semua data tersinkron real-time dengan keluarga."
    >
      <Wifi className="h-3.5 w-3.5" aria-hidden="true" />
      Tersinkron
    </span>
  );
}
