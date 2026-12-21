import { ArrowLeftRight, PiggyBank, HandCoins } from 'lucide-react';
import { formatDateId, formatRupiah } from '../../lib/format';
import { getIconComponent } from '../../lib/iconMap';
import type { Category, Transaction, Wallet } from '../../types';

interface TransactionRowProps {
  tx: Transaction;
  wallets: Wallet[];
  categories: Category[];
  hideBalance: boolean;
  onClick: (tx: Transaction) => void;
}

export function TransactionRow({ tx, wallets, categories, hideBalance, onClick }: TransactionRowProps) {
  const wallet = wallets.find((w) => w.id === tx.walletId);
  const toWallet = tx.toWalletId ? wallets.find((w) => w.id === tx.toWalletId) : undefined;
  const category = tx.categoryId ? categories.find((c) => c.id === tx.categoryId) : undefined;

  const isTransfer = tx.type === 'transfer';
  const isIncome = tx.type === 'income';
  const Icon = isTransfer
    ? ArrowLeftRight
    : tx.goalId
      ? PiggyBank
      : tx.debtId
        ? HandCoins
        : getIconComponent(category?.icon);

  const iconBg = isTransfer
    ? 'bg-teal-50 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300'
    : isIncome
      ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
      : 'bg-rose-50 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300';

  const title =
    tx.note?.trim() ||
    (isTransfer
      ? 'Transfer antar dompet'
      : tx.goalId
        ? 'Transaksi tabungan'
        : tx.debtId
          ? 'Hutang / piutang'
          : (category?.name ?? (isIncome ? 'Pemasukan' : 'Pengeluaran')));

  const subtitle = isTransfer
    ? `${wallet?.name ?? 'Dompet'} ke ${toWallet?.name ?? 'Dompet'}`
    : `${wallet?.name ?? 'Dompet'} · ${category?.name ?? (tx.goalId ? 'Tabungan' : tx.debtId ? 'Hutang/Piutang' : 'Umum')}`;

  return (
    <button
      type="button"
      onClick={() => onClick(tx)}
      className="flex min-h-[60px] w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-[var(--surface-subtle)]/70 active:bg-[var(--surface-subtle)]"
    >
      <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${iconBg}`}>
        <Icon className="h-5 w-5" aria-hidden="true" />
      </div>

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-[var(--text-primary)]">{title}</p>
        <p className="mt-0.5 truncate text-xs text-[var(--text-secondary)]">
          {subtitle} · {formatDateId(tx.date, 'dd MMM')} · {tx.createdByName}
        </p>
      </div>

      <div className="shrink-0 text-right">
        <p
          className={`text-sm font-bold tabular-nums ${
            isTransfer
              ? 'text-[var(--text-primary)]'
              : isIncome
                ? 'text-[var(--income)]'
                : 'text-[var(--expense)]'
          }`}
        >
          {hideBalance
            ? 'Rp ••••••'
            : `${isTransfer ? '' : isIncome ? '+' : '-'}${formatRupiah(tx.amount)}`}
        </p>
      </div>
    </button>
  );
}
