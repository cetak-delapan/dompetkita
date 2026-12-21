import { useMemo, useState } from 'react';
import { Plus, HandCoins, CheckCircle2, Trash2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useData } from '../contexts/DataContext';
import { useTheme } from '../contexts/ThemeContext';
import { useToast } from '../contexts/ToastContext';
import { addDebt, deleteDebt, settleDebt } from '../lib/firestoreService';
import { formatDateId, formatRupiah, todayISO } from '../lib/format';
import type { DebtRecord, DebtType } from '../types';
import { Modal } from '../components/ui/Modal';
import { CurrencyInput } from '../components/ui/CurrencyInput';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { LoadingState } from '../components/ui/LoadingState';
import { EmptyState } from '../components/ui/EmptyState';

export function DebtsPage() {
  const { user, profile } = useAuth();
  const { debts, wallets, loading } = useData();
  const { hideBalance } = useTheme();
  const { showToast } = useToast();

  const [tab, setTab] = useState<DebtType>('debt');
  const [createOpen, setCreateOpen] = useState(false);
  const [type, setType] = useState<DebtType>('debt');
  const [personName, setPersonName] = useState('');
  const [amount, setAmount] = useState(0);
  const [dueDate, setDueDate] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  const [settling, setSettling] = useState<DebtRecord | null>(null);
  const [payAmount, setPayAmount] = useState(0);
  const [payWalletId, setPayWalletId] = useState('');
  const [deleting, setDeleting] = useState<DebtRecord | null>(null);

  const filtered = useMemo(() => debts.filter((d) => d.type === tab), [debts, tab]);

  const totalDebt = useMemo(
    () => debts.filter((d) => d.type === 'debt' && d.status === 'active').reduce((s, d) => s + d.remainingAmount, 0),
    [debts]
  );
  const totalReceivable = useMemo(
    () => debts.filter((d) => d.type === 'receivable' && d.status === 'active').reduce((s, d) => s + d.remainingAmount, 0),
    [debts]
  );

  const openCreate = () => {
    setType(tab);
    setPersonName('');
    setAmount(0);
    setDueDate('');
    setNote('');
    setCreateOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile?.familyId || !user || !personName.trim() || amount <= 0) return;
    setBusy(true);
    try {
      await addDebt(profile.familyId, {
        type,
        personName: personName.trim(),
        amount,
        remainingAmount: amount,
        dueDate: dueDate || undefined,
        note: note.trim(),
        status: 'active',
        createdBy: user.uid,
        createdByName: profile.displayName || user.displayName || 'Anggota',
      });
      showToast('Catatan berhasil disimpan.', 'success');
      setCreateOpen(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan catatan.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const openSettle = (d: DebtRecord) => {
    setSettling(d);
    setPayAmount(d.remainingAmount);
    setPayWalletId(wallets[0]?.id ?? '');
  };

  const handleSettle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile?.familyId || !user || !settling || payAmount <= 0) return;
    setBusy(true);
    try {
      await settleDebt({
        familyId: profile.familyId,
        debt: settling,
        payAmount,
        walletId: payWalletId || undefined,
        userId: user.uid,
        userName: profile.displayName || user.displayName || 'Anggota',
        date: todayISO(),
      });
      showToast('Pembayaran berhasil dicatat.', 'success');
      setSettling(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memproses pembayaran.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!profile?.familyId || !deleting) return;
    setBusy(true);
    try {
      await deleteDebt(profile.familyId, deleting.id);
      showToast('Catatan dihapus.', 'success');
      setDeleting(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menghapus catatan.', 'error');
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <LoadingState />;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight sm:text-2xl">Hutang &amp; Piutang</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Pantau kewajiban bayar dan pinjaman yang belum kembali.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Catat Baru
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--surface-card)] p-4">
          <p className="text-xs text-[var(--text-secondary)]">Total Hutang Aktif</p>
          <p className="mt-1 text-lg font-extrabold tabular-nums text-[var(--expense)]">
            {formatRupiah(totalDebt, { hidden: hideBalance })}
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--surface-card)] p-4">
          <p className="text-xs text-[var(--text-secondary)]">Total Piutang Aktif</p>
          <p className="mt-1 text-lg font-extrabold tabular-nums text-[var(--income)]">
            {formatRupiah(totalReceivable, { hidden: hideBalance })}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-1 rounded-xl bg-[var(--surface-subtle)] p-1" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'debt'}
          onClick={() => setTab('debt')}
          className={`h-10 rounded-lg text-sm font-semibold ${
            tab === 'debt' ? 'bg-[var(--surface-card)] text-[var(--text-primary)] shadow-sm' : 'text-[var(--text-secondary)]'
          }`}
        >
          Hutang (Kita Pinjam)
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'receivable'}
          onClick={() => setTab('receivable')}
          className={`h-10 rounded-lg text-sm font-semibold ${
            tab === 'receivable'
              ? 'bg-[var(--surface-card)] text-[var(--text-primary)] shadow-sm'
              : 'text-[var(--text-secondary)]'
          }`}
        >
          Piutang (Dipinjam Orang)
        </button>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={HandCoins}
          title={tab === 'debt' ? 'Tidak ada catatan hutang' : 'Tidak ada catatan piutang'}
          description="Catat pinjaman beserta jatuh temponya agar tidak terlewat."
        />
      ) : (
        <div className="divide-y divide-[var(--border-default)] overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--surface-card)]">
          {filtered.map((d) => (
            <div key={d.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="truncate text-sm font-bold text-[var(--text-primary)]">{d.personName}</h2>
                  {d.status === 'paid' && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200">
                      <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                      Lunas
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                  {d.dueDate ? `Jatuh tempo ${formatDateId(d.dueDate)}` : 'Tanpa jatuh tempo'}
                  {d.note ? ` · ${d.note}` : ''}
                </p>
                <p className="mt-1 text-xs tabular-nums">
                  Sisa:{' '}
                  <span className="font-bold text-[var(--text-primary)]">
                    {formatRupiah(d.remainingAmount, { hidden: hideBalance })}
                  </span>{' '}
                  <span className="text-[var(--text-secondary)]">
                    dari {formatRupiah(d.amount, { hidden: hideBalance })}
                  </span>
                </p>
              </div>
              <div className="flex items-center gap-2">
                {d.status === 'active' && (
                  <button
                    type="button"
                    onClick={() => openSettle(d)}
                    className="h-10 rounded-xl bg-teal-700 px-3.5 text-xs font-semibold text-white hover:bg-teal-800"
                  >
                    {d.type === 'debt' ? 'Bayar' : 'Terima'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setDeleting(d)}
                  aria-label={`Hapus catatan ${d.personName}`}
                  className="flex h-10 w-10 items-center justify-center rounded-xl text-[var(--text-secondary)] hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-950/60 dark:hover:text-rose-300"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Tambah Hutang / Piutang">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-[var(--surface-subtle)] p-1">
            {(['debt', 'receivable'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setType(t)}
                className={`h-9 rounded-lg text-xs font-semibold ${
                  type === t ? 'bg-[var(--surface-card)] text-[var(--text-primary)] shadow-sm' : 'text-[var(--text-secondary)]'
                }`}
              >
                {t === 'debt' ? 'Hutang' : 'Piutang'}
              </button>
            ))}
          </div>
          <div>
            <label htmlFor="d-person" className="mb-1.5 block text-sm font-medium">
              Nama Pihak
            </label>
            <input
              id="d-person"
              type="text"
              required
              value={personName}
              onChange={(e) => setPersonName(e.target.value)}
              placeholder="Contoh: Bank / Rekan Kerja"
              className="h-11 w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-page)] px-3.5 text-sm"
            />
          </div>
          <CurrencyInput id="d-amount" label="Nominal" value={amount} onChange={setAmount} required />
          <div>
            <label htmlFor="d-due" className="mb-1.5 block text-sm font-medium">
              Jatuh Tempo (Opsional)
            </label>
            <input
              id="d-due"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="h-11 w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-page)] px-3.5 text-sm"
            />
          </div>
          <div>
            <label htmlFor="d-note" className="mb-1.5 block text-sm font-medium">
              Catatan (Opsional)
            </label>
            <input
              id="d-note"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Keterangan singkat"
              className="h-11 w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-page)] px-3.5 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={busy || amount <= 0}
            className="h-11 w-full rounded-xl bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
          >
            {busy ? 'Menyimpan...' : 'Simpan Catatan'}
          </button>
        </form>
      </Modal>

      <Modal
        open={Boolean(settling)}
        onClose={() => setSettling(null)}
        title={settling?.type === 'debt' ? `Bayar Hutang: ${settling?.personName}` : `Terima Pelunasan: ${settling?.personName}`}
      >
        <form onSubmit={handleSettle} className="space-y-4">
          <CurrencyInput id="d-pay" label="Nominal Dibayar" value={payAmount} onChange={setPayAmount} required />
          <div>
            <label htmlFor="d-wallet" className="mb-1.5 block text-sm font-medium">
              Hubungkan ke Dompet
            </label>
            <select
              id="d-wallet"
              value={payWalletId}
              onChange={(e) => setPayWalletId(e.target.value)}
              className="h-11 w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-page)] px-3 text-sm"
            >
              <option value="">Jangan ubah saldo dompet</option>
              {wallets.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            disabled={busy || payAmount <= 0}
            className="h-11 w-full rounded-xl bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
          >
            {busy ? 'Memproses...' : 'Simpan Pembayaran'}
          </button>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        title="Hapus catatan ini?"
        message="Catatan hutang/piutang akan dihapus. Transaksi pelunasan sebelumnya tetap ada di riwayat."
        busy={busy}
      />
    </div>
  );
}
