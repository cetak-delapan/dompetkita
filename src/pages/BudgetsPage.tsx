import { useMemo, useState } from 'react';
import { Plus, Gauge, Trash2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useData } from '../contexts/DataContext';
import { useTheme } from '../contexts/ThemeContext';
import { useToast } from '../contexts/ToastContext';
import { currentMonthKey, formatMonthLabel, formatRupiah } from '../lib/format';
import { deleteBudget, upsertBudget } from '../lib/firestoreService';
import { getIconComponent } from '../lib/iconMap';
import type { Budget } from '../types';
import { Modal } from '../components/ui/Modal';
import { CurrencyInput } from '../components/ui/CurrencyInput';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { LoadingState } from '../components/ui/LoadingState';
import { EmptyState } from '../components/ui/EmptyState';

export function BudgetsPage() {
  const { profile } = useAuth();
  const { budgets, categories, transactions, loading } = useData();
  const { hideBalance } = useTheme();
  const { showToast } = useToast();

  const [monthKey, setMonthKey] = useState(currentMonthKey());
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Budget | null>(null);
  const [categoryId, setCategoryId] = useState('');
  const [limitAmount, setLimitAmount] = useState(0);
  const [deleting, setDeleting] = useState<Budget | null>(null);
  const [busy, setBusy] = useState(false);

  const expenseCategories = useMemo(
    () => categories.filter((c) => c.type === 'expense'),
    [categories]
  );

  const spentByCat = useMemo(() => {
    const map = new Map<string, number>();
    for (const tx of transactions) {
      if (tx.type !== 'expense' || !tx.date.startsWith(monthKey) || !tx.categoryId) continue;
      map.set(tx.categoryId, (map.get(tx.categoryId) ?? 0) + tx.amount);
    }
    return map;
  }, [transactions, monthKey]);

  const monthBudgets = useMemo(() => {
    return budgets
      .filter((b) => b.monthKey === monthKey)
      .map((b) => {
        const spent = spentByCat.get(b.categoryId) ?? 0;
        const pct = b.limitAmount > 0 ? Math.round((spent / b.limitAmount) * 100) : 0;
        const cat = categories.find((c) => c.id === b.categoryId);
        return { ...b, spent, pct, cat };
      })
      .sort((a, b) => b.pct - a.pct);
  }, [budgets, monthKey, spentByCat, categories]);

  const totalLimit = monthBudgets.reduce((s, b) => s + b.limitAmount, 0);
  const totalSpent = monthBudgets.reduce((s, b) => s + b.spent, 0);

  const openCreate = () => {
    setEditing(null);
    setCategoryId(expenseCategories[0]?.id ?? '');
    setLimitAmount(0);
    setModalOpen(true);
  };

  const openEdit = (b: Budget) => {
    setEditing(b);
    setCategoryId(b.categoryId);
    setLimitAmount(b.limitAmount);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile?.familyId || !categoryId || limitAmount <= 0) return;
    setBusy(true);
    try {
      const existingSame = budgets.find(
        (b) => b.monthKey === monthKey && b.categoryId === categoryId && b.id !== editing?.id
      );
      await upsertBudget(
        profile.familyId,
        { categoryId, monthKey, limitAmount },
        editing?.id ?? existingSame?.id
      );
      showToast('Anggaran bulanan disimpan.', 'success');
      setModalOpen(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan anggaran.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!profile?.familyId || !deleting) return;
    setBusy(true);
    try {
      await deleteBudget(profile.familyId, deleting.id);
      showToast('Anggaran dihapus.', 'success');
      setDeleting(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menghapus anggaran.', 'error');
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <LoadingState />;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight sm:text-2xl">Anggaran Bulanan</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            {formatMonthLabel(monthKey)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <label htmlFor="budget-month" className="sr-only">
            Pilih bulan anggaran
          </label>
          <input
            id="budget-month"
            type="month"
            value={monthKey}
            onChange={(e) => setMonthKey(e.target.value)}
            className="h-10 rounded-xl border border-[var(--border-default)] bg-[var(--surface-card)] px-3 text-sm"
          />
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Atur Limit
          </button>
        </div>
      </div>

      {monthBudgets.length > 0 && (
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--surface-card)] p-4">
            <p className="text-xs text-[var(--text-secondary)]">Total Terpakai</p>
            <p className="mt-1 text-lg font-extrabold tabular-nums text-[var(--text-primary)]">
              {formatRupiah(totalSpent, { hidden: hideBalance })}
            </p>
          </div>
          <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--surface-card)] p-4">
            <p className="text-xs text-[var(--text-secondary)]">Total Anggaran</p>
            <p className="mt-1 text-lg font-extrabold tabular-nums text-[var(--accent)]">
              {formatRupiah(totalLimit, { hidden: hideBalance })}
            </p>
          </div>
        </div>
      )}

      {monthBudgets.length === 0 ? (
        <EmptyState
          icon={Gauge}
          title="Belum ada anggaran untuk bulan ini"
          description="Tetapkan batas pengeluaran per kategori agar keluarga mudah mengontrol arus kas."
          action={
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex h-10 items-center rounded-xl bg-teal-700 px-4 text-xs font-semibold text-white hover:bg-teal-800"
            >
              Atur Anggaran Pertama
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {monthBudgets.map((b) => {
            const Icon = getIconComponent(b.cat?.icon);
            const over = b.pct > 100;
            const warn = b.pct >= 80 && !over;
            const barClass = over ? 'bg-rose-600' : warn ? 'bg-amber-600' : 'bg-teal-700 dark:bg-teal-400';
            const badgeText = over ? 'Melebihi' : warn ? 'Hampir habis' : 'Aman';
            const badgeClass = over
              ? 'bg-rose-50 text-rose-800 dark:bg-rose-950/60 dark:text-rose-200'
              : warn
                ? 'bg-amber-50 text-amber-900 dark:bg-amber-950/60 dark:text-amber-200'
                : 'bg-emerald-50 text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200';

            return (
              <article
                key={b.id}
                className="rounded-2xl border border-[var(--border-default)] bg-[var(--surface-card)] p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => openEdit(b)}
                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                  >
                    <div
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white"
                      style={{ backgroundColor: b.cat?.color ?? '#0f766e' }}
                    >
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-[var(--text-primary)]">
                        {b.cat?.name ?? 'Kategori'}
                      </p>
                      <span className={`mt-0.5 inline-block rounded-md px-2 py-0.5 text-[11px] font-semibold ${badgeClass}`}>
                        {badgeText} ({b.pct}%)
                      </span>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleting(b)}
                    aria-label={`Hapus anggaran ${b.cat?.name ?? ''}`}
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-950/60 dark:hover:text-rose-300"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                <div className="mt-4">
                  <div className="h-2.5 overflow-hidden rounded-full bg-[var(--surface-subtle)]">
                    <div className={`h-full rounded-full ${barClass}`} style={{ width: `${Math.min(100, b.pct)}%` }} />
                  </div>
                  <div className="mt-2 flex justify-between text-xs tabular-nums text-[var(--text-secondary)]">
                    <span>Terpakai: {formatRupiah(b.spent, { hidden: hideBalance })}</span>
                    <span>Limit: {formatRupiah(b.limitAmount, { hidden: hideBalance })}</span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Ubah Limit Anggaran' : 'Atur Limit Anggaran'}>
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label htmlFor="b-cat" className="mb-1.5 block text-sm font-medium">
              Kategori Pengeluaran
            </label>
            <select
              id="b-cat"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="h-11 w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-page)] px-3 text-sm"
            >
              {expenseCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <CurrencyInput id="b-limit" label="Batas Anggaran per Bulan" value={limitAmount} onChange={setLimitAmount} required />
          <button
            type="submit"
            disabled={busy || limitAmount <= 0}
            className="h-11 w-full rounded-xl bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
          >
            {busy ? 'Menyimpan...' : 'Simpan Anggaran'}
          </button>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        title="Hapus anggaran ini?"
        message="Riwayat transaksi kategori ini tidak ikut terhapus."
        busy={busy}
      />
    </div>
  );
}
