import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDownLeft,
  ArrowUpRight,
  ArrowLeftRight,
  Plus,
  Wallet as WalletIcon,
  CalendarClock,
  PiggyBank,
  Gauge,
  ReceiptText,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useData } from '../contexts/DataContext';
import { useTheme } from '../contexts/ThemeContext';
import { useToast } from '../contexts/ToastContext';
import { currentMonthKey, formatMonthLabel, formatRupiah, todayISO } from '../lib/format';
import { createTransaction } from '../lib/firestoreService';
import { getIconComponent } from '../lib/iconMap';
import type { RecurringBill, Transaction, TransactionType } from '../types';
import { LoadingState } from '../components/ui/LoadingState';
import { EmptyState } from '../components/ui/EmptyState';
import { TransactionModal } from '../components/transactions/TransactionModal';
import { TransactionRow } from '../components/transactions/TransactionRow';

export function DashboardPage() {
  const { user, profile } = useAuth();
  const { wallets, categories, transactions, goals, budgets, recurring, totalBalance, loading } = useData();
  const { hideBalance } = useTheme();
  const { showToast } = useToast();

  const [txOpen, setTxOpen] = useState(false);
  const [txType, setTxType] = useState<TransactionType>('expense');
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [payingId, setPayingId] = useState<string | null>(null);

  const monthKey = currentMonthKey();

  const monthlyStats = useMemo(() => {
    let income = 0;
    let expense = 0;
    const spentByCat = new Map<string, number>();

    for (const tx of transactions) {
      if (!tx.date.startsWith(monthKey)) continue;
      if (tx.type === 'income') income += tx.amount;
      if (tx.type === 'expense') {
        expense += tx.amount;
        if (tx.categoryId) {
          spentByCat.set(tx.categoryId, (spentByCat.get(tx.categoryId) ?? 0) + tx.amount);
        }
      }
    }
    return { income, expense, net: income - expense, spentByCat };
  }, [transactions, monthKey]);

  const unpaidRecurring = useMemo(
    () => recurring.filter((r) => r.lastPaidMonth !== monthKey).slice(0, 3),
    [recurring, monthKey]
  );

  const budgetAlerts = useMemo(() => {
    return budgets
      .filter((b) => b.monthKey === monthKey)
      .map((b) => {
        const spent = monthlyStats.spentByCat.get(b.categoryId) ?? 0;
        const pct = b.limitAmount > 0 ? Math.round((spent / b.limitAmount) * 100) : 0;
        const cat = categories.find((c) => c.id === b.categoryId);
        return { ...b, spent, pct, categoryName: cat?.name ?? 'Kategori' };
      })
      .sort((a, b) => b.pct - a.pct)
      .slice(0, 3);
  }, [budgets, monthKey, monthlyStats.spentByCat, categories]);

  const recentTx = transactions.slice(0, 6);

  const handleQuickAction = (type: TransactionType) => {
    setEditingTx(null);
    setTxType(type);
    setTxOpen(true);
  };

  const handlePayRecurring = async (bill: RecurringBill) => {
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
      showToast(`Tagihan "${bill.name}" dicatat dan saldo diperbarui.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal mencatat tagihan.', 'error');
    } finally {
      setPayingId(null);
    }
  };

  if (loading) return <LoadingState />;

  return (
    <div className="space-y-6">
      {/* Greeting */}
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-2xl">
            Ringkasan {formatMonthLabel(monthKey)}
          </h1>
          <p className="mt-0.5 text-sm text-[var(--text-secondary)]">
            Halo, {profile?.displayName ?? 'Keluarga'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => handleQuickAction('expense')}
          className="hidden h-10 items-center gap-1.5 rounded-xl bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800 sm:inline-flex"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Catat Cepat
        </button>
      </div>

      {/* Primary Hero Balance Card (single focal point) */}
      <section className="rounded-2xl bg-teal-800 p-5 text-white shadow-sm sm:p-6 dark:bg-teal-900">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-teal-100">Total Saldo Semua Dompet</p>
            <p className="mt-1 text-[clamp(1.65rem,5vw,2.35rem)] font-extrabold leading-tight tracking-tight tabular-nums">
              {formatRupiah(totalBalance, { hidden: hideBalance })}
            </p>
            <p className="mt-1 text-xs text-teal-100/90">
              {wallets.length} sumber dana aktif · Selisih bulan ini{' '}
              <span className="font-semibold tabular-nums">
                {formatRupiah(monthlyStats.net, { hidden: hideBalance, signed: true })}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => handleQuickAction('income')}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-white/15 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-white/25"
            >
              <ArrowDownLeft className="h-4 w-4" aria-hidden="true" />
              Masuk
            </button>
            <button
              type="button"
              onClick={() => handleQuickAction('expense')}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-white/15 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-white/25"
            >
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              Keluar
            </button>
            <button
              type="button"
              onClick={() => handleQuickAction('transfer')}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-white/15 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-white/25"
            >
              <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
              Transfer
            </button>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 border-t border-white/15 pt-4">
          <div className="min-w-0">
            <p className="text-xs text-teal-100">Pemasukan Bulan Ini</p>
            <p className="mt-0.5 truncate text-base font-bold tabular-nums sm:text-lg">
              {formatRupiah(monthlyStats.income, { hidden: hideBalance })}
            </p>
          </div>
          <div className="min-w-0">
            <p className="text-xs text-teal-100">Pengeluaran Bulan Ini</p>
            <p className="mt-0.5 truncate text-base font-bold tabular-nums sm:text-lg">
              {formatRupiah(monthlyStats.expense, { hidden: hideBalance })}
            </p>
          </div>
        </div>
      </section>

      {/* Wallets Horizontal Strip */}
      <section aria-labelledby="wallets-heading">
        <div className="mb-3 flex items-center justify-between">
          <h2 id="wallets-heading" className="text-base font-bold text-[var(--text-primary)]">
            Dompet &amp; Rekening
          </h2>
          <Link to="/wallets" className="text-xs font-semibold text-[var(--accent)] hover:underline">
            Kelola semua
          </Link>
        </div>

        {wallets.length === 0 ? (
          <EmptyState
            icon={WalletIcon}
            title="Belum ada dompet"
            description="Tambahkan akun bank, cash, atau e-wallet keluarga untuk mulai mencatat."
            action={
              <Link
                to="/wallets"
                className="inline-flex h-10 items-center rounded-xl bg-teal-700 px-4 text-xs font-semibold text-white hover:bg-teal-800"
              >
                Tambah Dompet
              </Link>
            }
          />
        ) : (
          <div className="no-scrollbar flex gap-3 overflow-x-auto pb-1 sm:grid sm:grid-cols-2 sm:overflow-visible lg:grid-cols-3">
            {wallets.map((w) => {
              const Icon = getIconComponent(w.icon);
              const typeLabel =
                w.type === 'cash'
                  ? 'Tunai'
                  : w.type === 'bank'
                    ? 'Bank'
                    : w.type === 'ewallet'
                      ? 'E-Wallet'
                      : 'Tabungan';
              return (
                <Link
                  key={w.id}
                  to="/wallets"
                  className="flex min-w-[205px] shrink-0 flex-col justify-between rounded-2xl border border-[var(--border-default)] bg-[var(--surface-card)] p-4 transition-colors hover:border-[var(--accent)] sm:min-w-0"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div
                      className="flex h-9 w-9 items-center justify-center rounded-xl text-white"
                      style={{ backgroundColor: w.color }}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <span className="rounded-lg bg-[var(--surface-subtle)] px-2 py-0.5 text-[11px] font-semibold text-[var(--text-secondary)]">
                      {typeLabel}
                    </span>
                  </div>
                  <div className="mt-4">
                    <p className="truncate text-xs font-medium text-[var(--text-secondary)]">{w.name}</p>
                    <p className="mt-0.5 truncate text-base font-bold tabular-nums text-[var(--text-primary)]">
                      {formatRupiah(w.balance, { hidden: hideBalance })}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* Secondary Row: Recent Transactions + Actionable Highlights */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.35fr_1fr]">
        {/* Recent Transactions */}
        <section aria-labelledby="recent-tx-heading">
          <div className="mb-3 flex items-center justify-between">
            <h2 id="recent-tx-heading" className="text-base font-bold text-[var(--text-primary)]">
              Transaksi Terakhir
            </h2>
            <Link to="/transactions" className="text-xs font-semibold text-[var(--accent)] hover:underline">
              Lihat semua
            </Link>
          </div>

          {recentTx.length === 0 ? (
            <EmptyState
              icon={ReceiptText}
              title="Belum ada transaksi tercatat"
              description="Catat pemasukan atau pengeluaran pertama keluarga untuk melihat riwayat dan saldo terupdate."
              action={
                <button
                  type="button"
                  onClick={() => handleQuickAction('expense')}
                  className="inline-flex h-10 items-center rounded-xl bg-teal-700 px-4 text-xs font-semibold text-white hover:bg-teal-800"
                >
                  Catat Transaksi Pertama
                </button>
              }
            />
          ) : (
            <div className="divide-y divide-[var(--border-default)] overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--surface-card)]">
              {recentTx.map((tx) => (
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
          )}
        </section>

        {/* Actionable Stack: Upcoming Bills, Budget Progress, Goals */}
        <div className="space-y-5">
          {/* Tagihan Rutin */}
          <section aria-labelledby="bills-heading" className="rounded-2xl border border-[var(--border-default)] bg-[var(--surface-card)] p-4">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CalendarClock className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                <h2 id="bills-heading" className="text-sm font-bold text-[var(--text-primary)]">
                  Tagihan Bulan Ini
                </h2>
              </div>
              <Link to="/recurring" className="text-xs font-semibold text-[var(--accent)] hover:underline">
                Atur
              </Link>
            </div>
            {unpaidRecurring.length === 0 ? (
              <p className="text-xs text-[var(--text-secondary)]">
                {recurring.length === 0
                  ? 'Belum ada jadwal tagihan rutin.'
                  : 'Semua tagihan rutin bulan ini sudah tercatat.'}
              </p>
            ) : (
              <ul className="space-y-2.5">
                {unpaidRecurring.map((bill) => (
                  <li key={bill.id} className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[var(--text-primary)]">{bill.name}</p>
                      <p className="text-xs text-[var(--text-secondary)] tabular-nums">
                        Tgl {bill.dueDay} · {formatRupiah(bill.amount, { hidden: hideBalance })}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={payingId === bill.id}
                      onClick={() => handlePayRecurring(bill)}
                      className="h-9 shrink-0 rounded-lg border border-teal-700/30 bg-teal-50 px-3 text-xs font-semibold text-teal-900 hover:bg-teal-100 disabled:opacity-50 dark:border-teal-400/30 dark:bg-teal-950/60 dark:text-teal-200"
                    >
                      {payingId === bill.id ? '...' : 'Bayar'}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Anggaran Bulanan */}
          <section aria-labelledby="budgets-heading" className="rounded-2xl border border-[var(--border-default)] bg-[var(--surface-card)] p-4">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Gauge className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                <h2 id="budgets-heading" className="text-sm font-bold text-[var(--text-primary)]">
                  Status Anggaran
                </h2>
              </div>
              <Link to="/budgets" className="text-xs font-semibold text-[var(--accent)] hover:underline">
                Lihat
              </Link>
            </div>
            {budgetAlerts.length === 0 ? (
              <p className="text-xs text-[var(--text-secondary)]">
                Belum ada batas anggaran bulan ini. Atur limit pengeluaran agar keuangan terkendali.
              </p>
            ) : (
              <ul className="space-y-3">
                {budgetAlerts.map((b) => {
                  const barColor =
                    b.pct > 100 ? 'bg-rose-600' : b.pct >= 80 ? 'bg-amber-600' : 'bg-teal-700 dark:bg-teal-400';
                  return (
                    <li key={b.id}>
                      <div className="mb-1 flex items-center justify-between text-xs">
                        <span className="truncate font-semibold text-[var(--text-primary)]">{b.categoryName}</span>
                        <span className="shrink-0 font-semibold tabular-nums text-[var(--text-secondary)]">
                          {b.pct}%
                        </span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-[var(--surface-subtle)]">
                        <div className={`h-full rounded-full ${barColor}`} style={{ width: `${Math.min(100, b.pct)}%` }} />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* Target Tabungan */}
          <section aria-labelledby="goals-heading" className="rounded-2xl border border-[var(--border-default)] bg-[var(--surface-card)] p-4">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <PiggyBank className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                <h2 id="goals-heading" className="text-sm font-bold text-[var(--text-primary)]">
                  Target Tabungan
                </h2>
              </div>
              <Link to="/goals" className="text-xs font-semibold text-[var(--accent)] hover:underline">
                Kelola
              </Link>
            </div>
            {goals.length === 0 ? (
              <p className="text-xs text-[var(--text-secondary)]">
                Belum ada target tabungan. Buat celengan untuk dana darurat, sekolah, atau liburan.
              </p>
            ) : (
              <ul className="space-y-3">
                {goals.slice(0, 2).map((g) => {
                  const pct = g.targetAmount > 0 ? Math.min(100, Math.round((g.currentAmount / g.targetAmount) * 100)) : 0;
                  return (
                    <li key={g.id}>
                      <div className="mb-1 flex items-center justify-between gap-2 text-xs">
                        <span className="truncate font-semibold text-[var(--text-primary)]">{g.name}</span>
                        <span className="shrink-0 tabular-nums text-[var(--text-secondary)]">{pct}%</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-[var(--surface-subtle)]">
                        <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: g.color }} />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      </div>

      <TransactionModal
        open={txOpen}
        onClose={() => {
          setTxOpen(false);
          setEditingTx(null);
        }}
        initialType={txType}
        editingTx={editingTx}
      />
    </div>
  );
}
