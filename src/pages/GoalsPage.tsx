import { useState } from 'react';
import { Plus, PiggyBank, Trash2, ArrowDownToLine, ArrowUpFromLine } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useData } from '../contexts/DataContext';
import { useTheme } from '../contexts/ThemeContext';
import { useToast } from '../contexts/ToastContext';
import { WALLET_COLORS } from '../lib/defaults';
import { addGoal, adjustGoalProgress, deleteGoal } from '../lib/firestoreService';
import { formatDateId, formatRupiah, todayISO } from '../lib/format';
import type { SavingsGoal } from '../types';
import { Modal } from '../components/ui/Modal';
import { CurrencyInput } from '../components/ui/CurrencyInput';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { LoadingState } from '../components/ui/LoadingState';
import { EmptyState } from '../components/ui/EmptyState';

export function GoalsPage() {
  const { user, profile } = useAuth();
  const { goals, wallets, loading } = useData();
  const { hideBalance } = useTheme();
  const { showToast } = useToast();

  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState('');
  const [targetAmount, setTargetAmount] = useState(0);
  const [currentAmount, setCurrentAmount] = useState(0);
  const [deadline, setDeadline] = useState('');
  const [color, setColor] = useState(WALLET_COLORS[0]);
  const [busy, setBusy] = useState(false);

  const [adjustGoal, setAdjustGoal] = useState<SavingsGoal | null>(null);
  const [direction, setDirection] = useState<'deposit' | 'withdraw'>('deposit');
  const [adjAmount, setAdjAmount] = useState(0);
  const [adjWalletId, setAdjWalletId] = useState('');
  const [deleting, setDeleting] = useState<SavingsGoal | null>(null);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile?.familyId || !name.trim() || targetAmount <= 0) {
      showToast('Lengkapi nama target dan nominal lebih dari Rp 0.', 'error');
      return;
    }
    setBusy(true);
    try {
      await addGoal(profile.familyId, {
        name: name.trim(),
        targetAmount,
        currentAmount,
        deadline: deadline || undefined,
        color,
        icon: 'PiggyBank',
      });
      showToast('Target tabungan ditambahkan.', 'success');
      setCreateOpen(false);
      setName('');
      setTargetAmount(0);
      setCurrentAmount(0);
      setDeadline('');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal membuat target tabungan.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const openAdjust = (goal: SavingsGoal, dir: 'deposit' | 'withdraw') => {
    setAdjustGoal(goal);
    setDirection(dir);
    setAdjAmount(0);
    setAdjWalletId(wallets[0]?.id ?? '');
  };

  const handleAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile?.familyId || !user || !adjustGoal || adjAmount <= 0) return;
    setBusy(true);
    try {
      await adjustGoalProgress({
        familyId: profile.familyId,
        goal: adjustGoal,
        amount: adjAmount,
        direction,
        walletId: adjWalletId || undefined,
        userId: user.uid,
        userName: profile.displayName || user.displayName || 'Anggota',
        date: todayISO(),
      });
      showToast(
        direction === 'deposit' ? 'Setoran tabungan berhasil dicatat.' : 'Penarikan tabungan berhasil dicatat.',
        'success'
      );
      setAdjustGoal(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memperbarui tabungan.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!profile?.familyId || !deleting) return;
    setBusy(true);
    try {
      await deleteGoal(profile.familyId, deleting.id);
      showToast('Target tabungan dihapus.', 'success');
      setDeleting(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menghapus target.', 'error');
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <LoadingState />;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight sm:text-2xl">Target Tabungan</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Pantau celengan bersama untuk dana darurat, pendidikan, atau liburan.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Target Baru
        </button>
      </div>

      {goals.length === 0 ? (
        <EmptyState
          icon={PiggyBank}
          title="Belum ada target tabungan"
          description="Buat target pertama agar progres tabungan keluarga bisa dipantau bersama."
          action={
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="inline-flex h-10 items-center rounded-xl bg-teal-700 px-4 text-xs font-semibold text-white hover:bg-teal-800"
            >
              Buat Target Pertama
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {goals.map((g) => {
            const pct = g.targetAmount > 0 ? Math.min(100, Math.round((g.currentAmount / g.targetAmount) * 100)) : 0;
            const remaining = Math.max(0, g.targetAmount - g.currentAmount);
            return (
              <article
                key={g.id}
                className="flex flex-col rounded-2xl border border-[var(--border-default)] bg-[var(--surface-card)] p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="truncate text-base font-bold text-[var(--text-primary)]">{g.name}</h2>
                    <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                      {g.deadline ? `Tenggat ${formatDateId(g.deadline)}` : 'Tanpa tenggat waktu'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDeleting(g)}
                    aria-label={`Hapus target ${g.name}`}
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-950/60 dark:hover:text-rose-300"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                <div className="mt-4">
                  <div className="mb-1.5 flex items-baseline justify-between gap-2">
                    <span className="text-lg font-extrabold tabular-nums text-[var(--text-primary)]">
                      {formatRupiah(g.currentAmount, { hidden: hideBalance })}
                    </span>
                    <span className="text-xs font-bold tabular-nums text-[var(--accent)]">{pct}%</span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-[var(--surface-subtle)]">
                    <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, backgroundColor: g.color }} />
                  </div>
                  <div className="mt-2 flex items-center justify-between text-xs text-[var(--text-secondary)] tabular-nums">
                    <span>Target: {formatRupiah(g.targetAmount, { hidden: hideBalance })}</span>
                    <span>{remaining === 0 ? 'Tercapai' : `Kurang ${formatRupiah(remaining, { hidden: hideBalance })}`}</span>
                  </div>
                </div>

                <div className="mt-4 flex gap-2 border-t border-[var(--border-default)] pt-3.5">
                  <button
                    type="button"
                    onClick={() => openAdjust(g, 'deposit')}
                    className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-teal-700 px-3 text-xs font-semibold text-white hover:bg-teal-800"
                  >
                    <ArrowDownToLine className="h-4 w-4" aria-hidden="true" />
                    Setor
                  </button>
                  <button
                    type="button"
                    onClick={() => openAdjust(g, 'withdraw')}
                    className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border border-[var(--border-default)] px-3 text-xs font-semibold hover:bg-[var(--surface-subtle)]"
                  >
                    <ArrowUpFromLine className="h-4 w-4" aria-hidden="true" />
                    Tarik
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Create Goal Modal */}
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Target Tabungan Baru">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label htmlFor="g-name" className="mb-1.5 block text-sm font-medium">
              Nama Target
            </label>
            <input
              id="g-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Dana Darurat, Biaya Sekolah"
              className="h-11 w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-page)] px-3.5 text-sm"
            />
          </div>
          <CurrencyInput id="g-target" label="Nominal Target" value={targetAmount} onChange={setTargetAmount} required />
          <CurrencyInput id="g-current" label="Saldo Terkumpul Awal (Opsional)" value={currentAmount} onChange={setCurrentAmount} />
          <div>
            <label htmlFor="g-deadline" className="mb-1.5 block text-sm font-medium">
              Tenggat Waktu (Opsional)
            </label>
            <input
              id="g-deadline"
              type="date"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              className="h-11 w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-page)] px-3.5 text-sm"
            />
          </div>
          <div>
            <span className="mb-1.5 block text-sm font-medium">Warna Progres</span>
            <div className="flex flex-wrap gap-2">
              {WALLET_COLORS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setColor(hex)}
                  aria-label={`Pilih warna ${hex}`}
                  className={`h-8 w-8 rounded-lg border-2 ${color === hex ? 'border-[var(--text-primary)]' : 'border-transparent'}`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          </div>
          <button
            type="submit"
            disabled={busy}
            className="h-11 w-full rounded-xl bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
          >
            {busy ? 'Menyimpan...' : 'Simpan Target'}
          </button>
        </form>
      </Modal>

      {/* Deposit / Withdraw Modal */}
      <Modal
        open={Boolean(adjustGoal)}
        onClose={() => setAdjustGoal(null)}
        title={direction === 'deposit' ? `Setor ke ${adjustGoal?.name}` : `Tarik dari ${adjustGoal?.name}`}
      >
        <form onSubmit={handleAdjust} className="space-y-4">
          <CurrencyInput id="g-adj-amount" label="Nominal" value={adjAmount} onChange={setAdjAmount} required />
          <div>
            <label htmlFor="g-adj-wallet" className="mb-1.5 block text-sm font-medium">
              Hubungkan ke Dompet
            </label>
            <select
              id="g-adj-wallet"
              value={adjWalletId}
              onChange={(e) => setAdjWalletId(e.target.value)}
              className="h-11 w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-page)] px-3 text-sm"
            >
              <option value="">Jangan ubah saldo dompet (catat progres saja)</option>
              {wallets.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Jika dompet dipilih, saldo dompet akan otomatis {direction === 'deposit' ? 'berkurang' : 'bertambah'} dan tercatat di riwayat.
            </p>
          </div>
          <button
            type="submit"
            disabled={busy || adjAmount <= 0}
            className="h-11 w-full rounded-xl bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
          >
            {busy ? 'Menyimpan...' : direction === 'deposit' ? 'Konfirmasi Setoran' : 'Konfirmasi Penarikan'}
          </button>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        title={`Hapus target "${deleting?.name}"?`}
        message="Progres target ini akan dihapus dari daftar tabungan."
        busy={busy}
      />
    </div>
  );
}
