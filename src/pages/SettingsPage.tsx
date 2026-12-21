import { useEffect, useState } from 'react';
import { Sun, Moon, Monitor, Eye, EyeOff, Download, LogOut } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { useToast } from '../contexts/ToastContext';
import { updateUserProfileName } from '../lib/firestoreService';
import type { ThemeMode } from '../types';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function SettingsPage() {
  const { user, profile, logout } = useAuth();
  const { mode, setMode, hideBalance, toggleHideBalance } = useTheme();
  const { showToast } = useToast();

  const [displayName, setDisplayName] = useState(profile?.displayName ?? '');
  const [saving, setSaving] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    setDisplayName(profile?.displayName ?? '');
  }, [profile?.displayName]);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !displayName.trim()) return;
    setSaving(true);
    try {
      await updateUserProfileName(user.uid, displayName, profile?.familyId);
      showToast('Nama profil diperbarui.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memperbarui profil.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleInstall = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    if (outcome === 'accepted') {
      showToast('DompetKami dipasang di perangkat.', 'success');
      setInstallPrompt(null);
    }
  };

  const themeOptions: { value: ThemeMode; label: string; icon: typeof Sun }[] = [
    { value: 'light', label: 'Terang', icon: Sun },
    { value: 'dark', label: 'Gelap', icon: Moon },
    { value: 'system', label: 'Ikuti HP', icon: Monitor },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-extrabold tracking-tight sm:text-2xl">Pengaturan</h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Sesuaikan profil, tema tampilan, privasi saldo, dan pemasangan aplikasi.
        </p>
      </div>

      {/* Profil */}
      <section className="rounded-2xl border border-[var(--border-default)] bg-[var(--surface-card)] p-5">
        <h2 className="mb-3 text-sm font-bold">Profil Akun</h2>
        <form onSubmit={handleSaveProfile} className="space-y-3">
          <div>
            <label htmlFor="s-name" className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
              Nama Tampilan (muncul di riwayat transaksi)
            </label>
            <input
              id="s-name"
              type="text"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="h-11 w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-page)] px-3.5 text-sm"
            />
          </div>
          <div>
            <span className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Email</span>
            <p className="rounded-xl bg-[var(--surface-subtle)] px-3.5 py-2.5 text-sm text-[var(--text-secondary)]">
              {profile?.email ?? user?.email}
            </p>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="h-11 rounded-xl bg-teal-700 px-5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
          >
            {saving ? 'Menyimpan...' : 'Simpan Profil'}
          </button>
        </form>
      </section>

      {/* Tema & Privasi */}
      <section className="space-y-4 rounded-2xl border border-[var(--border-default)] bg-[var(--surface-card)] p-5">
        <div>
          <h2 className="text-sm font-bold">Tema Tampilan</h2>
          <div className="mt-2.5 grid grid-cols-3 gap-2">
            {themeOptions.map((opt) => {
              const Icon = opt.icon;
              const active = mode === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setMode(opt.value)}
                  className={`flex h-12 flex-col items-center justify-center gap-1 rounded-xl border text-xs font-semibold transition-colors ${
                    active
                      ? 'border-[var(--accent)] bg-teal-50 text-teal-900 dark:bg-teal-950/60 dark:text-teal-200'
                      : 'border-[var(--border-default)] bg-[var(--surface-page)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-[var(--border-default)] pt-4">
          <div>
            <h2 className="text-sm font-bold">Sembunyikan Nominal Saldo</h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Sensor angka Rupiah saat membuka aplikasi di tempat umum.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={hideBalance}
            onClick={toggleHideBalance}
            className={`inline-flex h-10 items-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold ${
              hideBalance
                ? 'border-[var(--accent)] bg-teal-50 text-teal-900 dark:bg-teal-950/60 dark:text-teal-200'
                : 'border-[var(--border-default)] bg-[var(--surface-page)] text-[var(--text-primary)]'
            }`}
          >
            {hideBalance ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
            {hideBalance ? 'Tersembunyi' : 'Terlihat'}
          </button>
        </div>
      </section>

      {/* Install PWA */}
      <section className="rounded-2xl border border-[var(--border-default)] bg-[var(--surface-card)] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold">Pasang di Layar Utama (PWA)</h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              {installPrompt
                ? 'DompetKami siap dipasang seperti aplikasi native di perangkat ini.'
                : 'Di Chrome Android buka menu titik tiga lalu pilih Tambahkan ke layar utama. Di Safari iOS tekan Bagikan lalu Add to Home Screen.'}
            </p>
          </div>
          {installPrompt && (
            <button
              type="button"
              onClick={handleInstall}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-teal-700 px-4 text-xs font-semibold text-white hover:bg-teal-800"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Pasang Aplikasi
            </button>
          )}
        </div>
      </section>

      {/* Logout */}
      <button
        type="button"
        onClick={logout}
        className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl border border-rose-600/35 bg-[var(--surface-card)] text-sm font-semibold text-rose-700 hover:bg-rose-50 dark:border-rose-400/35 dark:text-rose-300 dark:hover:bg-rose-950/50"
      >
        <LogOut className="h-4 w-4" aria-hidden="true" />
        Keluar dari Akun
      </button>
    </div>
  );
}
