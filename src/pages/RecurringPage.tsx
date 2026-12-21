import { useState } from 'react';
import { Plus, CalendarClock, CheckCircle2, Trash2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useData } from '../contexts/DataContext';
import { useTheme } from '../contexts/ThemeContext';
import { useToast } from '../contexts/ToastContext';
import { currentMonthKey, formatMonthLabel, formatRupiah, todayISO } from '../lib/format';
import { addRecurring, createTransaction, deleteRecurring } from '../lib/firestoreService';
import type { RecurringBill } from '../types';
import { Modal } from '../components/ui/Modal';
import { CurrencyInput } from '../components/ui/CurrencyInput';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { LoadingState } from '../components/ui/LoadingState';
import { EmptyState } from '../components/ui/EmptyState';

export function RecurringPage() {
  const { user, profile } = useAuth();
  const { recurring, wallets, categories, loading } = useData();
  const { hideBalance } = useTheme();
  const { showToast } = useToast();

  const monthKey = currentMonthKey();
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [type, setType] = useState<'expense' | 'income'>('expense');
  const [amount, setAmount] = useState(0);
  const [walletId, setWalletId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [dueDay, setDueDay] = useState(1);
  const [busy, setBusy] = useState(false);
  const [payingId, setPayingId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<RecurringBill | null>(null);

  const openCreate = () => {
    setName('');
    setType('expense');
    setAmount(0);
    setWalletId(wallets[0]?.id ?? '');
    setCategoryId(categories.find((c) => c.type === 'expense')?.id ?? '');
    setDueDay(new Date().getDate());
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile?.familyId || !name.trim() || amount <= 0 || !walletId) return;
    setBusy(true);
    try {
      await addRecurring(profile.familyId, {
        name: name.trim(),
        type,
        amount,
        walletId,
        categoryId,
        dueDay: Math.min(31, Math.max(1, dueDay)),
      });
      showToast('Tagihan rutin ditambahkan.', 'success');
      setModalOpen(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menambah tagihan.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handlePayNow = async (bill: RecurringBill) => {
    if (!profile?.familyId || !user) return;
    setPayingId(bill.id);
    try {
      await createTransaction(
        profile.familyId,
        {
          type: bill.type,
          amount: bill.amount,
          walletId: bill.walletId,
          categoryId: bill.categoryId,
          note: bill.name,
          date: todayISO(),
          createdBy: user.uid,
          createdByName: profile.displayName || user.displayName || 'Anggota',
          recurringId: bill.id,
        },
        { recurringPaidMonth: monthKey }
      );
      showToast(`"${bill.name}" tercatat untuk ${formatMonthLabel(monthKey)}.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal mencatat tagihan.', 'error');
    } finally {
      setPayingId(null);
    }
  };

  const handleDelete = async () => {
    if (!profile?.familyId || !deleting) return;
    setBusy(true);
    try {
      await deleteRecurring(profile.familyId, deleting.id);
      showToast('Tagihan rutin dihapus.', 'success');
      setDeleting(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menghapus tagihan.', 'error');
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <LoadingState />;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight sm:text-2xl">Tagihan Rutin</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Status bulan {formatMonthLabel(monthKey)}. Klik catat untuk langsung potong saldo dompet.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Tambah Jadwal
        </button>
      </div>

      {recurring.length === 0 ? (
        <EmptyState
          icon={CalendarClock}
          title="Belum ada tagihan atau pemasukan rutin"
          description="Simpan jadwal listrik, internet, cicilan, atau gaji bulanan agar cukup 1 klik saat waktunya tiba."
          action={
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex h-10 items-center rounded-xl bg-teal-700 px-4 text-xs font-semibold text-white hover:bg-teal-800"
            >
              Tambah Jadwal Pertama
            </button>
          }
        />
      ) : (
        <div className="divide-y divide-[var(--border-default)] overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--surface-card)]">
          {recurring.map((bill) => {
            const paid = bill.lastPaidMonth === monthKey;
            const wallet = wallets.find((w) => w.id === bill.walletId);
            const cat = categories.find((c) => c.id === bill.categoryId);
            return (
              <div key={bill.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="truncate text-sm font-bold text-[var(--text-primary)]">{bill.name}</h2>
                    {paid ? (
                      <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200">
                        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                        Tercatat
                      </span>
                    ) : (
                      <span className="inline-block rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-900 dark:bg-amber-950/60 dark:text-amber-200">
                        Jatuh tempo tgl {bill.dueDay}
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                    {wallet?.name ?? 'Dompet'} · {cat?.name ?? 'Umum'} ·{' '}
                    <span className="font-semibold tabular-nums text-[var(--text-primary)]">
                      {formatRupiah(bill.amount, { hidden: hideBalance })}
                    </span>
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {!paid && (
                    <button
                      type="button"
                      disabled={payingId === bill.id}
                      onClick={() => handlePayNow(bill)}
                      className="h-10 rounded-xl bg-teal-700 px-3.5 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
                    >
                      {payingId === bill.id ? 'Menyimpan...' : bill.type === 'income' ? 'Catat Terima' : 'Catat Bayar'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setDeleting(bill)}
                    aria-label={`Hapus jadwal ${bill.name}`}
                    className="flex h-10 w-10 items-center justify-center rounded-xl text-[var(--text-secondary)] hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-950/60 dark:hover:text-rose-300"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Tambah Tagihan / Transaksi Rutin">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-[var(--surface-subtle)] p-1">
            {(['expense', 'income'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => {
                  setType(t);
                  setCategoryId(categories.find((c) => c.type === t)?.id ?? '');
                }}
                className={`h-9 rounded-lg text-xs font-semibold ${
                  type === t ? 'bg-[var(--surface-card)] text-[var(--text-primary)] shadow-sm' : 'text-[var(--text-secondary)]'
                }`}
              >
                {t === 'expense' ? 'Tagihan / Keluar' : 'Pemasukan Rutin'}
              </button>
            ))}
          </div>
          <div>
            <label htmlFor="rec-name" className="mb-1.5 block text-sm font-medium">
              Nama Tagihan
            </label>
            <input
              id="rec-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Listrik PLN, WiFi Rumah"
              className="h-11 w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-page)] px-3.5 text-sm"
            />
          </div>
          <CurrencyInput id="rec-amount" label="Nominal" value={amount} onChange={setAmount} required />
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="rec-day" className="mb-1.5 block text-sm font-medium">
                Tanggal (1-31)
              </label>
              <input
                id="rec-day"
                type="number"
                min={1}
                max={31}
                required
                value={dueDay}
                onChange={(e) => setDueDay(Number(e.target.value))}
                className="h-11 w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-page)] px-3.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="rec-wallet" className="mb-1.5 block text-sm font-medium">
                Dompet Default
              </label>
              <select
                id="rec-wallet"
                value={walletId}
                onChange={(e) => setWalletId(e.target.value)}
                className="h-11 w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-page)] px-3 text-sm"
              >
                {wallets.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="rec-cat" className="mb-1.5 block text-sm font-medium">
              Kategori
            </label>
            <select
              id="rec-cat"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="h-11 w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-page)] px-3 text-sm"
            >
              {categories
                .filter((c) => c.type === type)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
            </select>
          </div>
          <button
            type="submit"
            disabled={busy || amount <= 0 || wallets.length === 0}
            className="h-11 w-full rounded-xl bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
          >
            {busy ? 'Menyimpan...' : 'Simpan Jadwal'}
          </button>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        title={`Hapus jadwal "${deleting?.name}"?`}
        message="Transaksi yang sudah tercatat sebelumnya tidak ikut terhapus."
        busy={busy}
      />
    </div>
  );
}
