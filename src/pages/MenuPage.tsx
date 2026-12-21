import { Link } from 'react-router-dom';
import {
  Wallet,
  PiggyBank,
  Gauge,
  CalendarClock,
  HandCoins,
  Tags,
  Users,
  Settings,
  ChevronRight,
} from 'lucide-react';
import { useData } from '../contexts/DataContext';

const MENU_GROUPS = [
  {
    title: 'Pengelolaan Keuangan',
    items: [
      { to: '/wallets', label: 'Dompet & Sumber Dana', desc: 'Cash, Bank, E-Wallet, dan Tabungan', icon: Wallet },
      { to: '/goals', label: 'Target Tabungan', desc: 'Celengan dan progres target dana keluarga', icon: PiggyBank },
      { to: '/budgets', label: 'Anggaran Bulanan', desc: 'Batas pengeluaran per kategori', icon: Gauge },
      { to: '/recurring', label: 'Tagihan Rutin', desc: 'Pengingat listrik, internet, cicilan', icon: CalendarClock },
      { to: '/debts', label: 'Hutang & Piutang', desc: 'Catat pinjaman dan status pelunasan', icon: HandCoins },
    ],
  },
  {
    title: 'Keluarga & Aplikasi',
    items: [
      { to: '/categories', label: 'Kategori Kustom', desc: 'Atur nama, ikon, dan warna kategori', icon: Tags },
      { to: '/family', label: 'Anggota Keluarga', desc: 'Kode undangan dan daftar anggota', icon: Users },
      { to: '/settings', label: 'Pengaturan', desc: 'Profil, tema terang/gelap, install PWA', icon: Settings },
    ],
  },
];

export function MenuPage() {
  const { family, members } = useData();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-extrabold tracking-tight sm:text-2xl">Menu</h1>
        <p className="text-sm text-[var(--text-secondary)]">
          {family?.name ?? 'Keluarga'} · {members.length} anggota tersinkron
        </p>
      </div>

      {MENU_GROUPS.map((group) => (
        <section key={group.title} aria-labelledby={`menu-${group.title}`}>
          <h2 id={`menu-${group.title}`} className="mb-2 px-1 text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
            {group.title}
          </h2>
          <div className="divide-y divide-[var(--border-default)] overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--surface-card)]">
            {group.items.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className="flex min-h-[64px] items-center gap-3.5 px-4 py-3 transition-colors hover:bg-[var(--surface-subtle)]/70"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-[var(--text-primary)]">{item.label}</p>
                    <p className="truncate text-xs text-[var(--text-secondary)]">{item.desc}</p>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-[var(--text-secondary)]" aria-hidden="true" />
                </Link>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
