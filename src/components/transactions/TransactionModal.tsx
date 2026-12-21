import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeftRight, AlertCircle, X } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useData } from '../../contexts/DataContext';
import { useToast } from '../../contexts/ToastContext';
import { createTransaction, deleteTransaction, updateTransaction } from '../../lib/firestoreService';
import { todayISO } from '../../lib/format';
import { getIconComponent } from '../../lib/iconMap';
import type { Transaction, TransactionType } from '../../types';
import { Modal } from '../ui/Modal';
import { CurrencyInput } from '../ui/CurrencyInput';
import { ConfirmDialog } from '../ui/ConfirmDialog';

interface TransactionModalProps {
  open: boolean;
  onClose: () => void;
  initialType?: TransactionType;
  editingTx?: Transaction | null;
  defaultWalletId?: string;
}

export function TransactionModal({
  open,
  onClose,
  initialType = 'expense',
  editingTx = null,
  defaultWalletId,
}: TransactionModalProps) {
  const { user, profile } = useAuth();
  const { wallets, categories } = useData();
  const { showToast } = useToast();

  const [type, setType] = useState<TransactionType>(initialType);
  const [amount, setAmount] = useState<number>(0);
  const [walletId, setWalletId] = useState<string>('');
  const [toWalletId, setToWalletId] = useState<string>('');
  const [categoryId, setCategoryId] = useState<string>('');
  const [note, setNote] = useState<string>('');
  const [date, setDate] = useState<string>(todayISO());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const filteredCategories = categories.filter((c) => c.type === type);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (editingTx) {
      setType(editingTx.type);
      setAmount(editingTx.amount);
      setWalletId(editingTx.walletId);
      setToWalletId(editingTx.toWalletId ?? '');
      setCategoryId(editingTx.categoryId ?? '');
      setNote(editingTx.note ?? '');
      setDate(editingTx.date);
    } else {
      setType(initialType);
      setAmount(0);
      const firstWallet = defaultWalletId ?? wallets[0]?.id ?? '';
      setWalletId(firstWallet);
      const secondWallet = wallets.find((w) => w.id !== firstWallet)?.id ?? '';
      setToWalletId(secondWallet);
      const defaultCat = categories.find((c) => c.type === initialType)?.id ?? '';
      setCategoryId(defaultCat);
      setNote('');
      setDate(todayISO());
    }
  }, [open, editingTx, initialType, defaultWalletId, wallets, categories]);

  const handleTypeChange = (nextType: TransactionType) => {
    setType(nextType);
    setError(null);
    if (nextType !== 'transfer') {
      const match = categories.find((c) => c.type === nextType);
      setCategoryId(match?.id ?? '');
    } else if (!toWalletId || toWalletId === walletId) {
      const other = wallets.find((w) => w.id !== walletId);
      setToWalletId(other?.id ?? '');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile?.familyId || !user) return;
    setError(null);

    if (amount <= 0) {
      setError('Masukkan nominal lebih dari Rp 0.');
      return;
    }
    if (!walletId) {
      setError('Pilih dompet sumber dana terlebih dahulu.');
      return;
    }
    if (type === 'transfer') {
      if (!toWalletId) {
        setError('Pilih dompet tujuan transfer.');
        return;
      }
      if (walletId === toWalletId) {
        setError('Dompet asal dan tujuan tidak boleh sama.');
        return;
      }
    }

    setSaving(true);
    try {
      if (editingTx) {
        await updateTransaction(profile.familyId, editingTx, {
          type,
          amount,
          walletId,
          toWalletId: type === 'transfer' ? toWalletId : undefined,
          categoryId: type === 'transfer' ? undefined : categoryId || undefined,
          note,
          date,
        });
        showToast('Transaksi diperbarui dan saldo disinkronkan.', 'success');
      } else {
        await createTransaction(profile.familyId, {
          type,
          amount,
          walletId,
          toWalletId: type === 'transfer' ? toWalletId : undefined,
          categoryId: type === 'transfer' ? undefined : categoryId || undefined,
          note,
          date,
          createdBy: user.uid,
          createdByName: profile.displayName || user.displayName || 'Anggota',
        });
        showToast(
          type === 'income'
            ? 'Pemasukan dicatat, saldo dompet bertambah.'
            : type === 'expense'
              ? 'Pengeluaran dicatat, saldo dompet berkurang.'
              : 'Transfer selesai, saldo kedua dompet disinkronkan.',
          'success'
        );
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan transaksi.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!profile?.familyId || !editingTx) return;
    setSaving(true);
    try {
      await deleteTransaction(profile.familyId, editingTx);
      showToast('Transaksi dihapus dan saldo dompet dikembalikan.', 'success');
      setConfirmDelete(false);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus transaksi.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        title={editingTx ? 'Edit Transaksi' : 'Catat Transaksi'}
        description="Saldo dompet otomatis menyesuaikan saat disimpan."
      >
        {wallets.length === 0 ? (
          <div className="space-y-4 py-2 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
              <AlertCircle className="h-6 w-6" aria-hidden="true" />
            </div>
            <p className="text-sm text-[var(--text-secondary)]">
              Kamu belum memiliki dompet atau rekening. Tambahkan minimal 1 dompet dulu sebelum mencatat transaksi.
            </p>
            <Link
              to="/wallets"
              onClick={onClose}
              className="inline-flex h-11 items-center justify-center rounded-xl bg-teal-700 px-5 text-sm font-semibold text-white hover:bg-teal-800"
            >
              Tambah Dompet Sekarang
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Switch jenis transaksi */}
            <div
              className="grid grid-cols-3 gap-1 rounded-xl bg-[var(--surface-subtle)] p-1"
              role="tablist"
              aria-label="Jenis transaksi"
            >
              {(
                [
                  { id: 'expense', label: 'Pengeluaran' },
                  { id: 'income', label: 'Pemasukan' },
                  { id: 'transfer', label: 'Transfer' },
                ] as const
              ).map((tab) => {
                const active = type === tab.id;
                const activeStyle =
                  tab.id === 'expense'
                    ? 'bg-rose-700 text-white shadow-sm dark:bg-rose-600'
                    : tab.id === 'income'
                      ? 'bg-emerald-700 text-white shadow-sm dark:bg-emerald-600'
                      : 'bg-teal-700 text-white shadow-sm dark:bg-teal-600';
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => handleTypeChange(tab.id)}
                    className={`h-10 rounded-lg text-xs font-semibold transition-colors sm:text-sm ${
                      active ? activeStyle : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {error && (
              <div className="flex items-start gap-2 rounded-xl border border-rose-600/30 bg-rose-50 px-3 py-2.5 text-xs font-medium text-rose-900 dark:border-rose-400/30 dark:bg-rose-950/60 dark:text-rose-200">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="flex-1">{error}</span>
                <button type="button" onClick={() => setError(null)} aria-label="Tutup pesan error">
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            )}

            <CurrencyInput id="tx-amount" label="Nominal" value={amount} onChange={setAmount} required />

            {/* Dompet */}
            <div className={type === 'transfer' ? 'grid grid-cols-1 gap-3 sm:grid-cols-[1fr_auto_1fr] sm:items-end' : ''}>
              <div>
                <label htmlFor="tx-wallet" className="mb-1.5 block text-sm font-medium text-[var(--text-primary)]">
                  {type === 'transfer' ? 'Dari Dompet' : 'Sumber Dana / Dompet'}
                </label>
                <select
                  id="tx-wallet"
                  value={walletId}
                  onChange={(e) => setWalletId(e.target.value)}
                  className="h-11 w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-page)] px-3 text-sm font-medium text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/25"
                >
                  {wallets.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name}
                    </option>
                  ))}
                </select>
              </div>

              {type === 'transfer' && (
                <>
                  <div className="hidden h-11 items-center justify-center text-[var(--text-secondary)] sm:flex">
                    <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div>
                    <label
                      htmlFor="tx-to-wallet"
                      className="mb-1.5 block text-sm font-medium text-[var(--text-primary)]"
                    >
                      Ke Dompet
                    </label>
                    <select
                      id="tx-to-wallet"
                      value={toWalletId}
                      onChange={(e) => setToWalletId(e.target.value)}
                      className="h-11 w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-page)] px-3 text-sm font-medium text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/25"
                    >
                      {wallets.length < 2 && <option value="">Tambah dompet lain dulu</option>}
                      {wallets
                        .filter((w) => w.id !== walletId)
                        .map((w) => (
                          <option key={w.id} value={w.id}>
                            {w.name}
                          </option>
                        ))}
                    </select>
                  </div>
                </>
              )}
            </div>

            {/* Kategori (khusus pemasukan / pengeluaran) */}
            {type !== 'transfer' && (
              <div>
                <span className="mb-1.5 block text-sm font-medium text-[var(--text-primary)]">Kategori</span>
                {filteredCategories.length === 0 ? (
                  <p className="text-xs text-[var(--text-secondary)]">
                    Belum ada kategori {type === 'income' ? 'pemasukan' : 'pengeluaran'}. Tambahkan di menu Kategori.
                  </p>
                ) : (
                  <div className="grid max-h-40 grid-cols-3 gap-2 overflow-y-auto pr-1 sm:grid-cols-4">
                    {filteredCategories.map((cat) => {
                      const Icon = getIconComponent(cat.icon);
                      const selected = categoryId === cat.id;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setCategoryId(cat.id)}
                          className={`flex min-h-[58px] flex-col items-center justify-center gap-1 rounded-xl border px-1.5 py-2 text-center transition-colors ${
                            selected
                              ? 'border-[var(--accent)] bg-teal-50 text-teal-950 dark:bg-teal-950/60 dark:text-teal-100'
                              : 'border-[var(--border-default)] bg-[var(--surface-page)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          <Icon className="h-4 w-4 shrink-0" style={{ color: cat.color }} aria-hidden="true" />
                          <span className="line-clamp-1 text-[11px] font-medium leading-tight">{cat.name}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="tx-date" className="mb-1.5 block text-sm font-medium text-[var(--text-primary)]">
                  Tanggal
                </label>
                <input
                  id="tx-date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  required
                  className="h-11 w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-page)] px-3 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/25"
                />
              </div>
              <div>
                <label htmlFor="tx-note" className="mb-1.5 block text-sm font-medium text-[var(--text-primary)]">
                  Catatan
                </label>
                <input
                  id="tx-note"
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Contoh: Belanja sayur pasar"
                  className="h-11 w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-page)] px-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/25"
                />
              </div>
            </div>

            <div className="flex gap-2.5 pt-2">
              {editingTx && (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  disabled={saving}
                  className="h-11 rounded-xl border border-rose-600/40 px-4 text-sm font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50 dark:border-rose-400/40 dark:text-rose-300 dark:hover:bg-rose-950/50"
                >
                  Hapus
                </button>
              )}
              <button
                type="submit"
                disabled={saving}
                className="h-11 flex-1 rounded-xl bg-teal-700 px-5 text-sm font-semibold text-white transition-colors hover:bg-teal-800 disabled:opacity-60"
              >
                {saving ? 'Menyimpan...' : editingTx ? 'Simpan Perubahan' : 'Simpan Transaksi'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={handleDelete}
        title="Hapus transaksi ini?"
        message="Saldo dompet terkait akan otomatis dikembalikan seperti sebelum transaksi ini dicatat."
        confirmLabel="Ya, Hapus"
        busy={saving}
      />
    </>
  );
}
