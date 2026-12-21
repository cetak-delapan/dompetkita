import { useMemo, useState } from 'react';
import {
  format,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  parseISO,
  isValid,
  startOfMonth,
  endOfMonth,
  addDays,
  addWeeks,
  addMonths,
} from 'date-fns';
import { id as idLocale } from 'date-fns/locale';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { Download, FileText, ChevronLeft, ChevronRight, BarChart3 } from 'lucide-react';
import { useData } from '../contexts/DataContext';
import { useTheme } from '../contexts/ThemeContext';
import { useToast } from '../contexts/ToastContext';
import { formatRupiah, todayISO } from '../lib/format';
import { exportTransactionsCSV, exportTransactionsPDF } from '../lib/export';
import { LoadingState } from '../components/ui/LoadingState';
import { EmptyState } from '../components/ui/EmptyState';

type PeriodMode = 'daily' | 'weekly' | 'monthly';

export function ReportsPage() {
  const { family, transactions, wallets, categories, members, loading } = useData();
  const { hideBalance, isDark } = useTheme();
  const { showToast } = useToast();

  const [periodMode, setPeriodMode] = useState<PeriodMode>('monthly');
  const [anchorDate, setAnchorDate] = useState<string>(todayISO());
  const [walletFilter, setWalletFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [memberFilter, setMemberFilter] = useState('all');
  const [chartCategoryType, setChartCategoryType] = useState<'expense' | 'income'>('expense');

  const anchor = useMemo(() => {
    const parsed = parseISO(anchorDate);
    return isValid(parsed) ? parsed : new Date();
  }, [anchorDate]);

  const range = useMemo(() => {
    if (periodMode === 'daily') {
      const key = format(anchor, 'yyyy-MM-dd');
      return {
        startKey: key,
        endKey: key,
        label: format(anchor, 'EEEE, dd MMMM yyyy', { locale: idLocale }),
        days: [anchor],
      };
    }
    if (periodMode === 'weekly') {
      const s = startOfWeek(anchor, { weekStartsOn: 1 });
      const e = endOfWeek(anchor, { weekStartsOn: 1 });
      return {
        startKey: format(s, 'yyyy-MM-dd'),
        endKey: format(e, 'yyyy-MM-dd'),
        label: `${format(s, 'dd MMM', { locale: idLocale })} - ${format(e, 'dd MMM yyyy', { locale: idLocale })}`,
        days: eachDayOfInterval({ start: s, end: e }),
      };
    }
    const s = startOfMonth(anchor);
    const e = endOfMonth(anchor);
    return {
      startKey: format(s, 'yyyy-MM-dd'),
      endKey: format(e, 'yyyy-MM-dd'),
      label: format(s, 'MMMM yyyy', { locale: idLocale }),
      days: eachDayOfInterval({ start: s, end: e }),
    };
  }, [periodMode, anchor]);

  const shiftPeriod = (dir: -1 | 1) => {
    if (periodMode === 'daily') setAnchorDate(format(addDays(anchor, dir), 'yyyy-MM-dd'));
    else if (periodMode === 'weekly') setAnchorDate(format(addWeeks(anchor, dir), 'yyyy-MM-dd'));
    else setAnchorDate(format(addMonths(anchor, dir), 'yyyy-MM-dd'));
  };

  const periodTransactions = useMemo(() => {
    return transactions.filter((tx) => {
      if (tx.date < range.startKey || tx.date > range.endKey) return false;
      if (walletFilter !== 'all' && tx.walletId !== walletFilter && tx.toWalletId !== walletFilter) return false;
      if (categoryFilter !== 'all' && tx.categoryId !== categoryFilter) return false;
      if (memberFilter !== 'all' && tx.createdBy !== memberFilter) return false;
      return true;
    });
  }, [transactions, range, walletFilter, categoryFilter, memberFilter]);

  const summary = useMemo(() => {
    let income = 0;
    let expense = 0;
    let transfer = 0;
    for (const tx of periodTransactions) {
      if (tx.type === 'income') income += tx.amount;
      else if (tx.type === 'expense') expense += tx.amount;
      else transfer += tx.amount;
    }
    return { income, expense, net: income - expense, transfer };
  }, [periodTransactions]);

  const barData = useMemo(() => {
    const map = new Map<string, { label: string; income: number; expense: number }>();
    for (const day of range.days) {
      const key = format(day, 'yyyy-MM-dd');
      const label =
        periodMode === 'daily'
          ? format(day, 'dd MMM', { locale: idLocale })
          : periodMode === 'weekly'
            ? format(day, 'EEE', { locale: idLocale })
            : format(day, 'd');
      map.set(key, { label, income: 0, expense: 0 });
    }
    for (const tx of periodTransactions) {
      if (tx.type === 'transfer') continue;
      const bucket = map.get(tx.date);
      if (!bucket) continue;
      if (tx.type === 'income') bucket.income += tx.amount;
      if (tx.type === 'expense') bucket.expense += tx.amount;
    }
    return Array.from(map.values());
  }, [range.days, periodTransactions, periodMode]);

  const categoryBreakdown = useMemo(() => {
    const totals = new Map<string, number>();
    for (const tx of periodTransactions) {
      if (tx.type !== chartCategoryType) continue;
      const key = tx.categoryId || '__uncat__';
      totals.set(key, (totals.get(key) ?? 0) + tx.amount);
    }
    const totalAll = Array.from(totals.values()).reduce((s, v) => s + v, 0);
    return Array.from(totals.entries())
      .map(([catId, value]) => {
        const cat = categories.find((c) => c.id === catId);
        return {
          id: catId,
          name: cat?.name ?? (chartCategoryType === 'expense' ? 'Pengeluaran Lain' : 'Pemasukan Lain'),
          value,
          color: cat?.color ?? '#64748b',
          pct: totalAll > 0 ? Math.round((value / totalAll) * 100) : 0,
        };
      })
      .sort((a, b) => b.value - a.value);
  }, [periodTransactions, categories, chartCategoryType]);

  const handleCSV = () => {
    if (periodTransactions.length === 0) {
      showToast('Tidak ada data transaksi pada periode ini untuk diekspor.', 'info');
      return;
    }
    exportTransactionsCSV({
      transactions: periodTransactions,
      wallets,
      categories,
      periodLabel: range.label,
      familyName: family?.name ?? 'Keluarga',
    });
    showToast('File CSV berhasil diunduh.', 'success');
  };

  const handlePDF = () => {
    if (periodTransactions.length === 0) {
      showToast('Tidak ada data transaksi pada periode ini untuk diekspor.', 'info');
      return;
    }
    exportTransactionsPDF({
      transactions: periodTransactions,
      wallets,
      categories,
      periodLabel: range.label,
      familyName: family?.name ?? 'Keluarga',
      totalIncome: summary.income,
      totalExpense: summary.expense,
    });
    showToast('File PDF berhasil diunduh.', 'success');
  };

  const axisColor = isDark ? '#9fb0bc' : '#475861';
  const gridColor = isDark ? '#24313d' : '#e2e8f0';
  const tooltipStyle = {
    backgroundColor: isDark ? '#131c24' : '#ffffff',
    borderColor: isDark ? '#293845' : '#d8e0e5',
    borderRadius: '12px',
    color: isDark ? '#eef3f6' : '#102027',
    fontSize: '12px',
  };

  if (loading) return <LoadingState />;

  return (
    <div className="space-y-5">
      {/* Header + Export Buttons */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight sm:text-2xl">Laporan Keuangan</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Transfer antar dompet tidak dihitung sebagai pemasukan atau pengeluaran.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleCSV}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--surface-card)] px-3.5 text-xs font-semibold hover:bg-[var(--surface-subtle)]"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            CSV / Excel
          </button>
          <button
            type="button"
            onClick={handlePDF}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 text-xs font-semibold text-white hover:bg-teal-800"
          >
            <FileText className="h-4 w-4" aria-hidden="true" />
            Unduh PDF
          </button>
        </div>
      </div>

      {/* Period Switcher + Date Navigation */}
      <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--surface-card)] p-4 space-y-3">
        <div className="grid grid-cols-3 gap-1 rounded-xl bg-[var(--surface-subtle)] p-1" role="tablist" aria-label="Pilih periode laporan">
          {(
            [
              { id: 'daily', label: 'Harian' },
              { id: 'weekly', label: 'Mingguan' },
              { id: 'monthly', label: 'Bulanan' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={periodMode === tab.id}
              onClick={() => setPeriodMode(tab.id)}
              className={`h-9 rounded-lg text-xs font-semibold transition-colors sm:text-sm ${
                periodMode === tab.id
                  ? 'bg-[var(--surface-card)] text-[var(--text-primary)] shadow-sm'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => shiftPeriod(-1)}
            aria-label="Periode sebelumnya"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-default)] hover:bg-[var(--surface-subtle)]"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <div className="flex flex-col items-center gap-1 sm:flex-row sm:gap-2">
            <span className="text-sm font-bold text-[var(--text-primary)]">{range.label}</span>
            <label htmlFor="report-date-picker" className="sr-only">
              Pilih tanggal patokan
            </label>
            <input
              id="report-date-picker"
              type="date"
              value={anchorDate}
              onChange={(e) => setAnchorDate(e.target.value)}
              className="h-8 rounded-lg border border-[var(--border-default)] bg-[var(--surface-page)] px-2 text-xs text-[var(--text-secondary)]"
            />
          </div>
          <button
            type="button"
            onClick={() => shiftPeriod(1)}
            aria-label="Periode berikutnya"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-default)] hover:bg-[var(--surface-subtle)]"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-2.5 border-t border-[var(--border-default)] pt-3 sm:grid-cols-3">
          <div>
            <label htmlFor="r-wallet" className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
              Filter Dompet
            </label>
            <select
              id="r-wallet"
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
            <label htmlFor="r-cat" className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
              Filter Kategori
            </label>
            <select
              id="r-cat"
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
            <label htmlFor="r-member" className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
              Filter Anggota
            </label>
            <select
              id="r-member"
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
      </div>

      {/* Summary Totals */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--surface-card)] p-4">
          <p className="text-xs font-medium text-[var(--text-secondary)]">Total Pemasukan</p>
          <p className="mt-1 text-lg font-extrabold tabular-nums text-[var(--income)]">
            {formatRupiah(summary.income, { hidden: hideBalance })}
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--surface-card)] p-4">
          <p className="text-xs font-medium text-[var(--text-secondary)]">Total Pengeluaran</p>
          <p className="mt-1 text-lg font-extrabold tabular-nums text-[var(--expense)]">
            {formatRupiah(summary.expense, { hidden: hideBalance })}
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--surface-card)] p-4">
          <p className="text-xs font-medium text-[var(--text-secondary)]">Selisih (Cashflow Bersih)</p>
          <p
            className={`mt-1 text-lg font-extrabold tabular-nums ${
              summary.net >= 0 ? 'text-[var(--income)]' : 'text-[var(--expense)]'
            }`}
          >
            {formatRupiah(summary.net, { hidden: hideBalance, signed: true })}
          </p>
        </div>
      </div>

      {periodTransactions.length === 0 ? (
        <EmptyState
          icon={BarChart3}
          title="Belum ada transaksi di periode ini"
          description="Pilih tanggal lain atau reset filter untuk melihat grafik pemasukan dan pengeluaran."
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {/* Bar Chart */}
          <section className="rounded-2xl border border-[var(--border-default)] bg-[var(--surface-card)] p-4 sm:p-5">
            <h2 className="text-sm font-bold text-[var(--text-primary)]">
              Arus Kas Masuk dan Keluar ({range.label})
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              Perbandingan nominal pemasukan dan pengeluaran per hari
            </p>
            <div className="mt-4 h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={barData} margin={{ top: 8, right: 4, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis
                    tick={{ fill: axisColor, fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => (v >= 1000000 ? `${(v / 1000000).toFixed(0)}jt` : v >= 1000 ? `${Math.round(v / 1000)}rb` : `${v}`)}
                  />
                  <Tooltip
                    contentStyle={tooltipStyle}
                    formatter={(value: number, name: string) => [
                      hideBalance ? 'Rp ••••••' : formatRupiah(value),
                      name === 'income' ? 'Pemasukan' : 'Pengeluaran',
                    ]}
                  />
                  <Bar dataKey="income" name="income" fill="#059669" radius={[4, 4, 0, 0]} maxBarSize={24} />
                  <Bar dataKey="expense" name="expense" fill="#e11d48" radius={[4, 4, 0, 0]} maxBarSize={24} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Donut Breakdown */}
          <section className="rounded-2xl border border-[var(--border-default)] bg-[var(--surface-card)] p-4 sm:p-5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-[var(--text-primary)]">
                  Distribusi per Kategori
                </h2>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                  Persentase kategori terbesar pada periode ini
                </p>
              </div>
              <div className="flex rounded-lg bg-[var(--surface-subtle)] p-0.5">
                <button
                  type="button"
                  onClick={() => setChartCategoryType('expense')}
                  className={`rounded-md px-2.5 py-1 text-xs font-semibold ${
                    chartCategoryType === 'expense'
                      ? 'bg-[var(--surface-card)] text-[var(--text-primary)] shadow-sm'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  Keluar
                </button>
                <button
                  type="button"
                  onClick={() => setChartCategoryType('income')}
                  className={`rounded-md px-2.5 py-1 text-xs font-semibold ${
                    chartCategoryType === 'income'
                      ? 'bg-[var(--surface-card)] text-[var(--text-primary)] shadow-sm'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  Masuk
                </button>
              </div>
            </div>

            {categoryBreakdown.length === 0 ? (
              <div className="flex h-56 items-center justify-center text-xs text-[var(--text-secondary)]">
                Tidak ada data {chartCategoryType === 'expense' ? 'pengeluaran' : 'pemasukan'} di periode ini.
              </div>
            ) : (
              <div className="mt-3 grid grid-cols-1 items-center gap-4 sm:grid-cols-[170px_1fr]">
                <div className="mx-auto h-44 w-44">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={categoryBreakdown}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={48}
                        outerRadius={76}
                        paddingAngle={2}
                      >
                        {categoryBreakdown.map((item) => (
                          <Cell key={item.id} fill={item.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={tooltipStyle}
                        formatter={(value: number) => (hideBalance ? 'Rp ••••••' : formatRupiah(value))}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <ul className="max-h-52 space-y-2 overflow-y-auto pr-1">
                  {categoryBreakdown.map((item) => (
                    <li key={item.id} className="flex items-center justify-between gap-2 text-xs">
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className="h-3 w-3 shrink-0 rounded-sm"
                          style={{ backgroundColor: item.color }}
                          aria-hidden="true"
                        />
                        <span className="truncate font-medium text-[var(--text-primary)]">{item.name}</span>
                      </div>
                      <div className="shrink-0 text-right tabular-nums">
                        <span className="font-semibold text-[var(--text-primary)]">
                          {formatRupiah(item.value, { hidden: hideBalance })}
                        </span>
                        <span className="ml-1.5 text-[var(--text-secondary)]">{item.pct}%</span>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
