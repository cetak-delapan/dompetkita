import { useMemo, useState } from 'react';
import { Plus, Search, SlidersHorizontal, ReceiptText, X } from 'lucide-react';
import { useData } from '../contexts/DataContext';
import { useTheme } from '../contexts/ThemeContext';
import { formatDateId, formatRupiah } from '../lib/format';
import type { Transaction, TransactionType } from '../types';
import { LoadingState } from '../components/ui/LoadingState';
import { EmptyState } from '../components/ui/EmptyState';
import { TransactionModal } from '../components/transactions/TransactionModal';
import { TransactionRow } from '../components/transactions/TransactionRow';

export function TransactionsPage() {
  const { transactions, wallets, categories, members, loading } = useData();
  const { hideBalance } = useTheme();

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | TransactionType>('all');
  const [walletFilter, setWalletFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [memberFilter, setMemberFilter] = useState('all');
  const [showFilters, setShowFilters] = useState(false);

  const [txOpen, setTxOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
      if (walletFilter !== 'all' && tx.walletId !== walletFilter && tx.toWalletId !== walletFilter) return false;
      if (categoryFilter !== 'all' && tx.categoryId !== categoryFilter) return false;
      if (memberFilter !== 'all' && tx.createdBy !== memberFilter) return false;
      if (q) {
        const catName = categories.find((c) => c.id === tx.categoryId)?.name?.toLowerCase() ?? '';
        const walletName = wallets.find((w) => w.id === tx.walletId)?.name?.toLowerCase() ?? '';
        const match =
          (tx.note ?? '').toLowerCase().includes(q) ||
          catName.includes(q) ||
          walletName.includes(q) ||
          (tx.createdByName ?? '').toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [transactions, search, typeFilter, walletFilter, categoryFilter, memberFilter, categories, wallets]);

  const grouped = useMemo(() => {
    const map = new Map<string, Transaction[]>();
    for (const tx of filtered) {
      const existing = map.get(tx.date) ?? [];
      existing.push(tx);
      map.set(tx.date, existing);
    }
    return Array.from(map.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [filtered]);

  const activeFilterCount =
    (typeFilter !== 'all' ? 1 : 0) +
    (walletFilter !== 'all' ? 1 : 0) +
    (categoryFilter !== 'all' ? 1 : 0) +
    (memberFilter !== 'all' ? 1 : 0);

  const resetFilters = () => {
    setTypeFilter('all');
    setWalletFilter('all');
    setCategoryFilter('all');
    setMemberFilter('all');
    setSearch('');
  };

  if (loading) return <LoadingState />;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight sm:text-2xl">Riwayat Transaksi</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            {filtered.length} transaksi ditampilkan
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingTx(null);
            setTxOpen(true);
          }}
          className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Catat
        </button>
      </div>

      {/* Search + Filter Toggle */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <label htmlFor="tx-search" className="sr-only">
            Cari transaksi
          </label>
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]"
            aria-hidden="true"
          />
          <input
            id="tx-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari catatan, kategori, dompet..."
            className="h-11 w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-card)] pl-10 pr-3.5 text-sm placeholder:text-[var(--text-secondary)]/70 focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/25"
          />
        </div>
        <button
          type="button"
          onClick={() => setShowFilters((v) => !v)}
          aria-expanded={showFilters}
          className={`inline-flex h-11 items-center gap-1.5 rounded-xl border px-3.5 text-sm font-semibold transition-colors ${
            showFilters || activeFilterCount > 0
              ? 'border-[var(--accent)] bg-teal-50 text-teal-900 dark:bg-teal-950/60 dark:text-teal-200'
              : 'border-[var(--border-default)] bg-[var(--surface-card)] text-[var(--text-primary)]'
          }`}
        >
          <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">Filter</span>
          {activeFilterCount > 0 && (
            <span className="flex h-5 min-w-5 items-center justify-center rounded-md bg-teal-700 px-1 text-[11px] font-bold text-white">
              {activeFilterCount}
            </span>
          )}
        </button>
      </div>

      {/* Expanded Filters */}
      {showFilters && (
        <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--surface-card)] p-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label htmlFor="f-type" className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                Jenis
              </label>
              <select
                id="f-type"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value as 'all' | TransactionType)}
                className="h-10 w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-page)] px-3 text-sm"
              >
                <option value="all">Semua jenis</option>
                <option value="expense">Pengeluaran</option>
                <option value="income">Pemasukan</option>
                <option value="transfer">Transfer</option>
              </select>
            </div>
            <div>
              <label htmlFor="f-wallet" className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                Dompet
              </label>
              <select
                id="f-wallet"
                value={walletFilter}
                onChange={(e) => setWalletFilter(e.target.value)}
                className="h-10 w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-page)] px-3 text-sm"
              >
                <option value="all">Semua dompet</option>
                {wallets.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="f-category" className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                Kategori
              </label>
              <select
                id="f-category"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="h-10 w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-page)] px-3 text-sm"
              >
                <option value="all">Semua kategori</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="f-member" className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                Anggota
              </label>
              <select
                id="f-member"
                value={memberFilter}
                onChange={(e) => setMemberFilter(e.target.value)}
                className="h-10 w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-page)] px-3 text-sm"
              >
                <option value="all">Semua anggota</option>
                {members.map((m) => (
                  <option key={m.uid} value={m.uid}>
                    {m.displayName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={resetFilters}
              className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent)] hover:underline"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              Reset semua filter
            </button>
          )}
        </div>
      )}

      {/* Grouped Transaction List */}
      {grouped.length === 0 ? (
        <EmptyState
          icon={ReceiptText}
          title={transactions.length === 0 ? 'Belum ada transaksi' : 'Tidak ada transaksi yang cocok'}
          description={
            transactions.length === 0
              ? 'Mulai catat pemasukan, pengeluaran, atau transfer antar dompet keluarga.'
              : 'Coba ubah kata kunci pencarian atau reset filter yang aktif.'
          }
          action={
            transactions.length === 0 ? (
              <button
                type="button"
                onClick={() => {
                  setEditingTx(null);
                  setTxOpen(true);
                }}
                className="inline-flex h-10 items-center rounded-xl bg-teal-700 px-4 text-xs font-semibold text-white hover:bg-teal-800"
              >
                Catat Transaksi
              </button>
            ) : (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex h-10 items-center rounded-xl border border-[var(--border-default)] px-4 text-xs font-semibold"
              >
                Reset Filter
              </button>
            )
          }
        />
      ) : (
        <div className="space-y-4">
          {grouped.map(([dateKey, items]) => {
            const dayNet = items.reduce((acc, tx) => {
              if (tx.type === 'income') return acc + tx.amount;
              if (tx.type === 'expense') return acc - tx.amount;
              return acc;
            }, 0);
            return (
              <section key={dateKey}>
                <div className="mb-1.5 flex items-center justify-between px-1">
                  <h2 className="text-xs font-bold text-[var(--text-secondary)]">
                    {formatDateId(dateKey, 'EEEE, dd MMM yyyy')}
                  </h2>
                  <span className="text-xs font-semibold tabular-nums text-[var(--text-secondary)]">
                    {formatRupiah(dayNet, { hidden: hideBalance, signed: true })}
                  </span>
                </div>
                <div className="divide-y divide-[var(--border-default)] overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--surface-card)]">
                  {items.map((tx) => (
                    <TransactionRow
                      key={tx.id}
                      tx={tx}
                      wallets={wallets}
                      categories={categories}
                      hideBalance={hideBalance}
                      onClick={(item) => {
                        setEditingTx(item);
                        setTxOpen(true);
                      }}
                    />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}

      <TransactionModal
        open={txOpen}
        onClose={() => {
          setTxOpen(false);
          setEditingTx(null);
        }}
        editingTx={editingTx}
      />
    </div>
  );
}
