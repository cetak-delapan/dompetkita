import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Users, Home, LogOut, AlertCircle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { createFamilyForUser, joinFamilyByInviteCode } from '../lib/firestoreService';
import { BrandMark } from '../components/layout/AppShell';

export function OnboardingPage() {
  const { user, profile, logout } = useAuth();
  const { showToast } = useToast();
  const [searchParams] = useSearchParams();
  const codeFromUrl = searchParams.get('join') ?? '';

  const [tab, setTab] = useState<'create' | 'join'>(codeFromUrl ? 'join' : 'create');
  const [familyName, setFamilyName] = useState('');
  const [inviteCode, setInviteCode] = useState(codeFromUrl.toUpperCase());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (codeFromUrl) {
      setTab('join');
      setInviteCode(codeFromUrl.toUpperCase());
    }
  }, [codeFromUrl]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!familyName.trim()) {
      setError('Masukkan nama keluarga kamu.');
      return;
    }
    setError(null);
    setBusy(true);
    try {
      await createFamilyForUser({
        uid: user.uid,
        email: profile?.email ?? user.email ?? '',
        displayName: profile?.displayName ?? user.displayName ?? 'Admin',
        photoURL: profile?.photoURL ?? user.photoURL ?? '',
        familyName,
      });
      showToast('Keluarga berhasil dibuat beserta dompet dan kategori awal.', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuat keluarga.');
    } finally {
      setBusy(false);
    }
  };

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!inviteCode.trim()) {
      setError('Masukkan kode undangan keluarga.');
      return;
    }
    setError(null);
    setBusy(true);
    try {
      const res = await joinFamilyByInviteCode({
        uid: user.uid,
        email: profile?.email ?? user.email ?? '',
        displayName: profile?.displayName ?? user.displayName ?? 'Anggota',
        photoURL: profile?.photoURL ?? user.photoURL ?? '',
        inviteCode,
      });
      showToast(`Berhasil bergabung ke ${res.familyName}.`, 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal bergabung ke keluarga.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--surface-page)] px-4 py-6 text-[var(--text-primary)]">
      <header className="mx-auto flex w-full max-w-md items-center justify-between">
        <div className="flex items-center gap-2">
          <BrandMark size={28} />
          <span className="text-base font-extrabold">DompetKami</span>
        </div>
        <button
          type="button"
          onClick={logout}
          className="inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          Keluar
        </button>
      </header>

      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-8">
        <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--surface-card)] p-6 shadow-sm">
          <h1 className="text-xl font-extrabold text-[var(--text-primary)]">
            Halo, {profile?.displayName ?? 'Selamat Datang'}
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Buat grup keluarga baru atau gabung memakai kode undangan dari pasangan atau anggota keluarga.
          </p>

          <div className="my-5 grid grid-cols-2 gap-1 rounded-xl bg-[var(--surface-subtle)] p-1" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'create'}
              onClick={() => {
                setTab('create');
                setError(null);
              }}
              className={`flex h-10 items-center justify-center gap-1.5 rounded-lg text-sm font-semibold transition-colors ${
                tab === 'create'
                  ? 'bg-[var(--surface-card)] text-[var(--text-primary)] shadow-sm'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Home className="h-4 w-4" aria-hidden="true" />
              Buat Baru
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'join'}
              onClick={() => {
                setTab('join');
                setError(null);
              }}
              className={`flex h-10 items-center justify-center gap-1.5 rounded-lg text-sm font-semibold transition-colors ${
                tab === 'join'
                  ? 'bg-[var(--surface-card)] text-[var(--text-primary)] shadow-sm'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Users className="h-4 w-4" aria-hidden="true" />
              Gabung Kode
            </button>
          </div>

          {error && (
            <div className="mb-4 flex items-start gap-2 rounded-xl border border-rose-600/30 bg-rose-50 px-3 py-2.5 text-xs font-medium text-rose-900 dark:border-rose-400/30 dark:bg-rose-950/60 dark:text-rose-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {tab === 'create' ? (
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label htmlFor="family-name" className="mb-1.5 block text-sm font-medium">
                  Nama Keluarga
                </label>
                <input
                  id="family-name"
                  type="text"
                  required
                  value={familyName}
                  onChange={(e) => setFamilyName(e.target.value)}
                  placeholder="Contoh: Keluarga Pratama"
                  className="h-11 w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-page)] px-3.5 text-sm focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/25"
                />
                <p className="mt-1.5 text-xs text-[var(--text-secondary)]">
                  Kami otomatis menyiapkan 2 dompet awal (Tunai Rumah &amp; Rekening Utama) serta kategori pemasukan dan pengeluaran yang bisa kamu ubah kapan saja.
                </p>
              </div>
              <button
                type="submit"
                disabled={busy}
                className="h-11 w-full rounded-xl bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
              >
                {busy ? 'Menyiapkan Keluarga...' : 'Buat Dompet Keluarga'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleJoin} className="space-y-4">
              <div>
                <label htmlFor="invite-code" className="mb-1.5 block text-sm font-medium">
                  Kode Undangan Keluarga
                </label>
                <input
                  id="invite-code"
                  type="text"
                  required
                  maxLength={10}
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                  placeholder="Contoh: K7P4M2"
                  className="h-12 w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-page)] px-3.5 text-center text-lg font-bold uppercase tracking-[0.2em] focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/25"
                />
                <p className="mt-1.5 text-xs text-[var(--text-secondary)]">
                  Minta kode 6 karakter dari admin keluarga di menu Keluarga.
                </p>
              </div>
              <button
                type="submit"
                disabled={busy}
                className="h-11 w-full rounded-xl bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
              >
                {busy ? 'Bergabung...' : 'Gabung Keluarga'}
              </button>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
