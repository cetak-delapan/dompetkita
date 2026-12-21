import { useState, type ReactNode } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  ReceiptText,
  Plus,
  BarChart3,
  Grid2x2,
  Wallet,
  PiggyBank,
  Gauge,
  CalendarClock,
  HandCoins,
  Tags,
  Users,
  Settings,
  Sun,
  Moon,
  Eye,
  EyeOff,
} from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';
import { useData } from '../../contexts/DataContext';
import { SyncIndicator } from './SyncIndicator';
import { TransactionModal } from '../transactions/TransactionModal';

const SIDEBAR_GROUPS = [
  {
    label: 'Ringkasan',
    items: [
      { to: '/', label: 'Beranda', icon: LayoutDashboard },
      { to: '/transactions', label: 'Riwayat', icon: ReceiptText },
      { to: '/reports', label: 'Laporan', icon: BarChart3 },
    ],
  },
  {
    label: 'Keuangan',
    items: [
      { to: '/wallets', label: 'Dompet', icon: Wallet },
      { to: '/goals', label: 'Target Tabungan', icon: PiggyBank },
      { to: '/budgets', label: 'Anggaran', icon: Gauge },
      { to: '/recurring', label: 'Tagihan Rutin', icon: CalendarClock },
      { to: '/debts', label: 'Hutang & Piutang', icon: HandCoins },
    ],
  },
  {
    label: 'Pengelolaan',
    items: [
      { to: '/categories', label: 'Kategori', icon: Tags },
      { to: '/family', label: 'Keluarga', icon: Users },
      { to: '/settings', label: 'Pengaturan', icon: Settings },
    ],
  },
];

export function BrandMark({ size = 28 }: { size?: number }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      width={size}
      height={size}
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="64" height="64" rx="16" fill="#0f766e" />
      <rect
        x="12"
        y="19"
        width="40"
        height="28"
        rx="6"
        fill="none"
        stroke="#ffffff"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <path
        d="M18 19v-3a5 5 0 0 1 5-5h22a3 3 0 0 1 3 3v5"
        fill="none"
        stroke="#99f6e4"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <rect x="38" y="29" width="14" height="8" rx="3" fill="#0f766e" stroke="#ffffff" strokeWidth="3.5" />
      <circle cx="43" cy="33" r="1.8" fill="#99f6e4" />
    </svg>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { isDark, toggleQuick, hideBalance, toggleHideBalance } = useTheme();
  const { family, error, clearError } = useData();
  const [txModalOpen, setTxModalOpen] = useState(false);
  const location = useLocation();

  const isMenuActive = [
    '/menu',
    '/wallets',
    '/goals',
    '/budgets',
    '/recurring',
    '/debts',
    '/categories',
    '/family',
    '/settings',
  ].includes(location.pathname);

  return (
    <div className="min-h-dvh bg-[var(--surface-page)] text-[var(--text-primary)] lg:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:sticky lg:top-0 lg:flex lg:h-dvh lg:w-64 lg:shrink-0 lg:flex-col lg:border-r lg:border-[var(--border-default)] lg:bg-[var(--surface-card)]">
        <div className="flex items-center gap-2.5 border-b border-[var(--border-default)] px-5 py-4">
          <BrandMark size={32} />
          <div className="min-w-0">
            <p className="truncate text-base font-extrabold tracking-tight text-[var(--text-primary)]">
              DompetKami
            </p>
            <p className="truncate text-xs text-[var(--text-secondary)]">
              {family?.name ?? 'Keuangan Keluarga'}
            </p>
          </div>
        </div>

        <div className="p-4">
          <button
            type="button"
            onClick={() => setTxModalOpen(true)}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 text-sm font-semibold text-white transition-colors hover:bg-teal-800 active:bg-teal-900"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Catat Transaksi
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 pb-6" aria-label="Navigasi utama desktop">
          {SIDEBAR_GROUPS.map((group) => (
            <div key={group.label} className="mb-5">
              <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                {group.label}
              </p>
              <ul className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <li key={item.to}>
                      <NavLink
                        to={item.to}
                        end={item.to === '/'}
                        className={({ isActive }) =>
                          `flex min-h-[42px] items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors ${
                            isActive
                              ? 'bg-teal-50 font-semibold text-teal-900 dark:bg-teal-950/60 dark:text-teal-200'
                              : 'text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]'
                          }`
                        }
                      >
                        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{item.label}</span>
                      </NavLink>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        <div className="border-t border-[var(--border-default)] p-3">
          <div className="flex items-center justify-between px-2">
            <SyncIndicator />
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={toggleHideBalance}
                aria-label={hideBalance ? 'Tampilkan saldo' : 'Sembunyikan saldo'}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]"
              >
                {hideBalance ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
              </button>
              <button
                type="button"
                onClick={toggleQuick}
                aria-label={isDark ? 'Ganti ke mode terang' : 'Ganti ke mode gelap'}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]"
              >
                {isDark ? <Sun className="h-4 w-4" aria-hidden="true" /> : <Moon className="h-4 w-4" aria-hidden="true" />}
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-h-dvh min-w-0 flex-1 flex-col">
        {/* Compact Mobile Top Header */}
        <header className="safe-top sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-[var(--border-default)] bg-[var(--surface-card)]/95 px-4 py-2.5 backdrop-blur-sm lg:hidden">
          <div className="flex min-w-0 items-center gap-2">
            <BrandMark size={28} />
            <div className="min-w-0">
              <p className="truncate text-sm font-extrabold leading-tight text-[var(--text-primary)]">
                DompetKita
              </p>
              <p className="truncate text-[11px] leading-tight text-[var(--text-secondary)]">
                {family?.name ?? 'Keluarga'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <SyncIndicator />
            <button
              type="button"
              onClick={toggleHideBalance}
              aria-label={hideBalance ? 'Tampilkan saldo' : 'Sembunyikan saldo'}
              className="flex h-10 w-10 items-center justify-center rounded-xl text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]"
            >
              {hideBalance ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
            </button>
            <button
              type="button"
              onClick={toggleQuick}
              aria-label={isDark ? 'Ganti ke mode terang' : 'Ganti ke mode gelap'}
              className="flex h-10 w-10 items-center justify-center rounded-xl text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]"
            >
              {isDark ? <Sun className="h-4 w-4" aria-hidden="true" /> : <Moon className="h-4 w-4" aria-hidden="true" />}
            </button>
          </div>
        </header>

        {error && (
          <div className="mx-4 mt-3 flex items-center justify-between gap-2 rounded-xl border border-rose-600/30 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-900 lg:mx-8 dark:border-rose-400/30 dark:bg-rose-950/60 dark:text-rose-200">
            <span>{error}</span>
            <button type="button" onClick={clearError} className="font-bold underline">
              Tutup
            </button>
          </div>
        )}

        <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-28 pt-4 sm:px-6 lg:px-8 lg:pb-10 lg:pt-7">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar (5 slots with center +) */}
      <nav
        aria-label="Navigasi bawah mobile"
        className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-[var(--border-default)] bg-[var(--surface-card)] lg:hidden"
      >
        <div className="mx-auto grid max-w-lg grid-cols-5 items-center px-1 pt-1.5">
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              `flex min-h-[52px] flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-medium transition-colors ${
                isActive ? 'font-bold text-[var(--accent)]' : 'text-[var(--text-secondary)]'
              }`
            }
          >
            <LayoutDashboard className="h-5 w-5" aria-hidden="true" />
            <span>Beranda</span>
          </NavLink>

          <NavLink
            to="/transactions"
            className={({ isActive }) =>
              `flex min-h-[52px] flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-medium transition-colors ${
                isActive ? 'font-bold text-[var(--accent)]' : 'text-[var(--text-secondary)]'
              }`
            }
          >
            <ReceiptText className="h-5 w-5" aria-hidden="true" />
            <span>Riwayat</span>
          </NavLink>

          <div className="flex items-center justify-center">
            <button
              type="button"
              onClick={() => setTxModalOpen(true)}
              aria-label="Catat transaksi baru"
              className="flex h-12 w-12 -translate-y-2 items-center justify-center rounded-2xl bg-teal-700 text-white shadow-md transition-transform hover:bg-teal-800 active:scale-95"
            >
              <Plus className="h-6 w-6" aria-hidden="true" />
            </button>
          </div>

          <NavLink
            to="/reports"
            className={({ isActive }) =>
              `flex min-h-[52px] flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-medium transition-colors ${
                isActive ? 'font-bold text-[var(--accent)]' : 'text-[var(--text-secondary)]'
              }`
            }
          >
            <BarChart3 className="h-5 w-5" aria-hidden="true" />
            <span>Laporan</span>
          </NavLink>

          <NavLink
            to="/menu"
            className={`flex min-h-[52px] flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-medium transition-colors ${
              isMenuActive ? 'font-bold text-[var(--accent)]' : 'text-[var(--text-secondary)]'
            }`}
          >
            <Grid2x2 className="h-5 w-5" aria-hidden="true" />
            <span>Menu</span>
          </NavLink>
        </div>
      </nav>

      <TransactionModal open={txModalOpen} onClose={() => setTxModalOpen(false)} />
    </div>
  );
}
