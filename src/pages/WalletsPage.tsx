import { useState } from 'react';
import { Plus, Pencil, Trash2, Wallet as WalletIcon } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useData } from '../contexts/DataContext';
import { useTheme } from '../contexts/ThemeContext';
import { useToast } from '../contexts/ToastContext';
import { WALLET_COLORS, WALLET_TYPES } from '../lib/defaults';
import { addWallet, deleteWallet, updateWallet } from '../lib/firestoreService';
import { formatRupiah } from '../lib/format';
import { getIconComponent } from '../lib/iconMap';
import type { Wallet, WalletType } from '../types';
import { Modal } from '../components/ui/Modal';
import { CurrencyInput } from '../components/ui/CurrencyInput';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { LoadingState } from '../components/ui/LoadingState';
import { EmptyState } from '../components/ui/EmptyState';

export function WalletsPage() {
  const { profile } = useAuth();
  const { wallets, totalBalance, loading } = useData();
  const { hideBalance } = useTheme();
  const { showToast } = useToast();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Wallet | null>(null);
  const [deleting, setDeleting] = useState<Wallet | null>(null);

  const [name, setName] = useState('');
  const [type, setType] = useState<WalletType>('bank');
  const [initialBalance, setInitialBalance] = useState(0);
  const [accountNumber, setAccountNumber] = useState('');
  const [color, setColor] = useState(WALLET_COLORS[0]);
  const [busy, setBusy] = useState(false);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setType('bank');
    setInitialBalance(0);
    setAccountNumber('');
    setColor(WALLET_COLORS[0]);
    setModalOpen(true);
  };

  const openEdit = (w: Wallet) => {
    setEditing(w);
    setName(w.name);
    setType(w.type);
    setInitialBalance(w.initialBalance);
    setAccountNumber(w.accountNumber ?? '');
    setColor(w.color);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile?.familyId || !name.trim()) return;
    setBusy(true);
    const icon = WALLET_TYPES.find((t) => t.value === type)?.icon ?? 'Wallet';
    try {
      if (editing) {
        await updateWallet(profile.familyId, editing, {
          name: name.trim(),
          type,
          initialBalance,
          accountNumber: accountNumber.trim(),
          color,
          icon,
        });
        showToast('Dompet diperbarui.', 'success');
      } else {
        await addWallet(profile.familyId, {
          name: name.trim(),
          type,
          initialBalance,
          accountNumber: accountNumber.trim(),
          color,
          icon,
        });
        showToast('Dompet baru berhasil ditambahkan.', 'success');
      }
      setModalOpen(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan dompet.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!profile?.familyId || !deleting) return;
    setBusy(true);
    try {
      await deleteWallet(profile.familyId, deleting.id);
      showToast(`Dompet "${deleting.name}" dihapus.`, 'success');
      setDeleting(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menghapus dompet.', 'error');
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <LoadingState />;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight sm:text-2xl">Dompet &amp; Sumber Dana</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Total saldo gabungan:{' '}
            <span className="font-bold tabular-nums text-[var(--text-primary)]">
              {formatRupiah(totalBalance, { hidden: hideBalance })}
            </span>
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Tambah Dompet
        </button>
      </div>

      {wallets.length === 0 ? (
        <EmptyState
          icon={WalletIcon}
          title="Belum ada dompet"
          description="Tambahkan rekening bank, tunai/cash, e-wallet, atau tabungan keluarga."
          action={
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex h-10 items-center rounded-xl bg-teal-700 px-4 text-xs font-semibold text-white hover:bg-teal-800"
            >
              Tambah Dompet Pertama
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {wallets.map((w) => {
            const Icon = getIconComponent(w.icon);
            const typeLabel = WALLET_TYPES.find((t) => t.value === w.type)?.label ?? w.type;
            return (
              <article
                key={w.id}
                className="flex flex-col justify-between rounded-2xl border border-[var(--border-default)] bg-[var(--surface-card)] p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white"
                      style={{ backgroundColor: w.color }}
                    >
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <h2 className="truncate text-sm font-bold text-[var(--text-primary)]">{w.name}</h2>
                      <p className="text-xs text-[var(--text-secondary)]">
                        {typeLabel}
                        {w.accountNumber ? ` · ${w.accountNumber}` : ''}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(w)}
                      aria-label={`Edit dompet ${w.name}`}
                      className="flex h-9 w-9 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]"
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleting(w)}
                      aria-label={`Hapus dompet ${w.name}`}
                      className="flex h-9 w-9 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-950/60 dark:hover:text-rose-300"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
                <div className="mt-5 border-t border-[var(--border-default)] pt-3">
                  <p className="text-xs text-[var(--text-secondary)]">Saldo saat ini</p>
                  <p className="mt-0.5 text-xl font-extrabold tabular-nums text-[var(--text-primary)]">
                    {formatRupiah(w.balance, { hidden: hideBalance })}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Dompet' : 'Tambah Dompet Baru'}
        description="Saldo awal akan otomatis disesuaikan dengan seluruh transaksi yang terhubung."
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label htmlFor="w-name" className="mb-1.5 block text-sm font-medium">
              Nama Dompet / Bank
            </label>
            <input
              id="w-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: BCA Keluarga, GoPay, Tunai"
              className="h-11 w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-page)] px-3.5 text-sm focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/25"
            />
          </div>

          <div>
            <label htmlFor="w-type" className="mb-1.5 block text-sm font-medium">
              Jenis Akun
            </label>
            <select
              id="w-type"
              value={type}
              onChange={(e) => setType(e.target.value as WalletType)}
              className="h-11 w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-page)] px-3 text-sm"
            >
              {WALLET_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>

          <CurrencyInput
            id="w-balance"
            label="Saldo Awal"
            value={initialBalance}
            onChange={setInitialBalance}
            helperText={
              editing
                ? 'Mengubah saldo awal akan menggeser saldo saat ini dengan selisihnya.'
                : 'Masukkan saldo yang ada di akun ini sekarang.'
            }
          />

          <div>
            <label htmlFor="w-acc" className="mb-1.5 block text-sm font-medium">
              Nomor Rekening / Catatan (Opsional)
            </label>
            <input
              id="w-acc"
              type="text"
              value={accountNumber}
              onChange={(e) => setAccountNumber(e.target.value)}
              placeholder="Contoh: **** 4321"
              className="h-11 w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-page)] px-3.5 text-sm"
            />
          </div>

          <div>
            <span className="mb-1.5 block text-sm font-medium">Warna Kartu</span>
            <div className="flex flex-wrap gap-2">
              {WALLET_COLORS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setColor(hex)}
                  aria-label={`Pilih warna ${hex}`}
                  className={`h-9 w-9 rounded-xl border-2 transition-transform ${
                    color === hex ? 'scale-105 border-[var(--text-primary)]' : 'border-transparent'
                  }`}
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
            {busy ? 'Menyimpan...' : editing ? 'Simpan Perubahan' : 'Tambahkan Dompet'}
          </button>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        title={`Hapus "${deleting?.name}"?`}
        message="Riwayat transaksi lama tetap tersimpan, namun dompet ini tidak akan lagi muncul di daftar sumber dana."
        busy={busy}
      />
    </div>
  );
}
