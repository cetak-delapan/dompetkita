import { useState } from 'react';
import { AlertCircle, Eye, EyeOff, Sun, Moon, Terminal } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { BrandMark } from '../components/layout/AppShell';

function translateFirebaseError(err: unknown): string {
  const code = (err as { code?: string })?.code ?? '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Email atau kata sandi tidak cocok.';
    case 'auth/email-already-in-use':
      return 'Email ini sudah terdaftar. Silakan masuk.';
    case 'auth/weak-password':
      return 'Kata sandi minimal 6 karakter.';
    case 'auth/invalid-email':
      return 'Format email tidak valid.';
    case 'auth/popup-closed-by-user':
      return 'Jendela login Google ditutup sebelum selesai.';
    case 'auth/unauthorized-domain':
      return 'Domain ini belum diizinkan di Firebase Authentication (Settings > Authorized domains).';
    default:
      return err instanceof Error ? err.message : 'Gagal masuk. Coba lagi.';
  }
}

export function AuthPage() {
  const { configured, loginWithGoogle, loginWithEmail, registerWithEmail } = useAuth();
  const { isDark, toggleQuick } = useTheme();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      if (mode === 'login') {
        await loginWithEmail(email, password);
      } else {
        if (!name.trim()) {
          setError('Nama lengkap wajib diisi.');
          setBusy(false);
          return;
        }
        await registerWithEmail(name, email, password);
      }
    } catch (err) {
      setError(translateFirebaseError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    setError(null);
    setBusy(true);
    try {
      await loginWithGoogle();
    } catch (err) {
      setError(translateFirebaseError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--surface-page)] text-[var(--text-primary)]">
      <header className="flex items-center justify-between px-5 py-4 sm:px-8">
        <div className="flex items-center gap-2.5">
          <BrandMark size={30} />
          <span className="text-base font-extrabold tracking-tight">DompetKita</span>
        </div>
        <button
          type="button"
          onClick={toggleQuick}
          aria-label={isDark ? 'Ganti ke mode terang' : 'Ganti ke mode gelap'}
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-default)] bg-[var(--surface-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          {isDark ? <Sun className="h-4 w-4" aria-hidden="true" /> : <Moon className="h-4 w-4" aria-hidden="true" />}
        </button>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 items-center px-4 pb-10 pt-2 sm:px-8">
        <div className="grid w-full gap-8 lg:grid-cols-[1.1fr_1fr] lg:items-center lg:gap-14">
          {/* Left Identity Summary */}
          <section className="space-y-4">
            <h1 className="text-[clamp(1.75rem,3.6vw,2.75rem)] font-extrabold leading-[1.15] tracking-tight text-[var(--text-primary)]">
              Catat keuangan satu keluarga dalam satu dompet bersama.
            </h1>
            <p className="max-w-lg text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
              Kelola saldo tunai, rekening bank, e-wallet, dan target tabungan yang langsung tersinkron saat siapa pun di keluarga mencatat pemasukan atau pengeluaran.
            </p>
            <dl className="grid grid-cols-1 gap-3 pt-2 sm:grid-cols-3">
              <div className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-card)] p-3.5">
                <dt className="text-xs font-semibold text-[var(--accent)]">Saldo Sinkron</dt>
                <dd className="mt-1 text-xs leading-snug text-[var(--text-secondary)]">
                  Otomatis bertambah atau berkurang per sumber dana.
                </dd>
              </div>
              <div className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-card)] p-3.5">
                <dt className="text-xs font-semibold text-[var(--accent)]">Multi Anggota</dt>
                <dd className="mt-1 text-xs leading-snug text-[var(--text-secondary)]">
                  Gabung cepat memakai kode undangan keluarga.
                </dd>
              </div>
              <div className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-card)] p-3.5">
                <dt className="text-xs font-semibold text-[var(--accent)]">Siap Offline</dt>
                <dd className="mt-1 text-xs leading-snug text-[var(--text-secondary)]">
                  Tetap bisa mencatat saat sinyal hilang dan sinkron otomatis.
                </dd>
              </div>
            </dl>
          </section>

          {/* Right Auth Form or Setup Guide */}
          <section className="rounded-2xl border border-[var(--border-default)] bg-[var(--surface-card)] p-6 shadow-sm sm:p-7">
            {!configured ? (
              <div className="space-y-4">
                <div className="flex items-center gap-2.5 text-amber-800 dark:text-amber-300">
                  <Terminal className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <h2 className="text-base font-bold">Konfigurasi Firebase Diperlukan</h2>
                </div>
                <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                  Aplikasi sudah siap dijalankan. Salin file <code className="rounded bg-[var(--surface-subtle)] px-1.5 py-0.5 text-xs font-semibold">.env.example</code> menjadi <code className="rounded bg-[var(--surface-subtle)] px-1.5 py-0.5 text-xs font-semibold">.env</code>, lalu isi kredensial project Firebase kamu.
                </p>
                <ol className="list-decimal space-y-1.5 pl-5 text-xs leading-relaxed text-[var(--text-secondary)]">
                  <li>Buat project gratis (Spark Plan) di Firebase Console.</li>
                  <li>Aktifkan Authentication: Google dan Email/Password.</li>
                  <li>Buat database Cloud Firestore lalu terapkan isi file <code className="rounded bg-[var(--surface-subtle)] px-1 py-0.5">firestore.rules</code>.</li>
                  <li>Isi nilai <code className="rounded bg-[var(--surface-subtle)] px-1 py-0.5">VITE_FIREBASE_*</code> di <code className="rounded bg-[var(--surface-subtle)] px-1 py-0.5">.env</code> dan di Environment Variables Vercel.</li>
                </ol>
              </div>
            ) : (
              <>
                <div className="mb-5 grid grid-cols-2 gap-1 rounded-xl bg-[var(--surface-subtle)] p-1" role="tablist">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === 'login'}
                    onClick={() => {
                      setMode('login');
                      setError(null);
                    }}
                    className={`h-10 rounded-lg text-sm font-semibold transition-colors ${
                      mode === 'login'
                        ? 'bg-[var(--surface-card)] text-[var(--text-primary)] shadow-sm'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    Masuk
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === 'register'}
                    onClick={() => {
                      setMode('register');
                      setError(null);
                    }}
                    className={`h-10 rounded-lg text-sm font-semibold transition-colors ${
                      mode === 'register'
                        ? 'bg-[var(--surface-card)] text-[var(--text-primary)] shadow-sm'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    Daftar Akun
                  </button>
                </div>

                {error && (
                  <div className="mb-4 flex items-start gap-2 rounded-xl border border-rose-600/30 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-900 dark:border-rose-400/30 dark:bg-rose-950/60 dark:text-rose-200">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{error}</span>
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-3.5">
                  {mode === 'register' && (
                    <div>
                      <label htmlFor="auth-name" className="mb-1.5 block text-sm font-medium">
                        Nama Panggilan / Lengkap
                      </label>
                      <input
                        id="auth-name"
                        type="text"
                        required
                        autoComplete="name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Contoh: Ayah Budi"
                        className="h-11 w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-page)] px-3.5 text-sm placeholder:text-[var(--text-secondary)]/60 focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/25"
                      />
                    </div>
                  )}

                  <div>
                    <label htmlFor="auth-email" className="mb-1.5 block text-sm font-medium">
                      Email
                    </label>
                    <input
                      id="auth-email"
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="nama@email.com"
                      className="h-11 w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-page)] px-3.5 text-sm placeholder:text-[var(--text-secondary)]/60 focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/25"
                    />
                  </div>

                  <div>
                    <label htmlFor="auth-password" className="mb-1.5 block text-sm font-medium">
                      Kata Sandi
                    </label>
                    <div className="relative">
                      <input
                        id="auth-password"
                        type={showPw ? 'text' : 'password'}
                        required
                        minLength={6}
                        autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Minimal 6 karakter"
                        className="h-11 w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-page)] pl-3.5 pr-11 text-sm placeholder:text-[var(--text-secondary)]/60 focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/25"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPw((v) => !v)}
                        aria-label={showPw ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                        className="absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      >
                        {showPw ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={busy}
                    className="h-11 w-full rounded-xl bg-teal-700 px-4 text-sm font-semibold text-white transition-colors hover:bg-teal-800 disabled:opacity-60"
                  >
                    {busy ? 'Memproses...' : mode === 'login' ? 'Masuk ke DompetKita' : 'Buat Akun Baru'}
                  </button>
                </form>

                <div className="my-4 flex items-center gap-3">
                  <div className="h-px flex-1 bg-[var(--border-default)]" />
                  <span className="text-xs font-medium text-[var(--text-secondary)]">atau</span>
                  <div className="h-px flex-1 bg-[var(--border-default)]" />
                </div>

                <button
                  type="button"
                  onClick={handleGoogle}
                  disabled={busy}
                  className="flex h-11 w-full items-center justify-center gap-2.5 rounded-xl border border-[var(--border-default)] bg-[var(--surface-page)] px-4 text-sm font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-subtle)] disabled:opacity-60"
                >
                  <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                    />
                  </svg>
                  Lanjutkan dengan Google
                </button>
              </>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
