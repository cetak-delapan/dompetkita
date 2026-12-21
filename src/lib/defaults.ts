import type { CategoryType, WalletType } from '../types';

export const WALLET_COLORS = [
  '#0f766e', // emerald teal
  '#0369a1', // ocean blue
  '#1d4ed8', // royal blue
  '#4338ca', // indigo
  '#047857', // forest green
  '#b45309', // warm amber
  '#be123c', // crimson
  '#334155', // slate
];

export const WALLET_TYPES: { value: WalletType; label: string; icon: string }[] = [
  { value: 'cash', label: 'Cash / Tunai', icon: 'Banknote' },
  { value: 'bank', label: 'Rekening Bank', icon: 'Landmark' },
  { value: 'ewallet', label: 'E-Wallet', icon: 'Smartphone' },
  { value: 'savings', label: 'Tabungan', icon: 'PiggyBank' },
];

export const CATEGORY_ICON_CHOICES = [
  'UtensilsCrossed',
  'ShoppingBasket',
  'Car',
  'Zap',
  'Wifi',
  'Home',
  'HeartPulse',
  'GraduationCap',
  'Baby',
  'ShoppingBag',
  'Coffee',
  'Gift',
  'Shield',
  'Plane',
  'Briefcase',
  'BadgeDollarSign',
  'TrendingUp',
  'Wallet',
  'PiggyBank',
  'Tag',
];

export const DEFAULT_WALLETS: { name: string; type: WalletType; color: string; icon: string }[] = [
  { name: 'Tunai Rumah', type: 'cash', color: '#047857', icon: 'Banknote' },
  { name: 'Rekening Utama', type: 'bank', color: '#0f766e', icon: 'Landmark' },
];

export const DEFAULT_CATEGORIES: { name: string; type: CategoryType; icon: string; color: string }[] = [
  // Pengeluaran
  { name: 'Belanja Dapur', type: 'expense', icon: 'ShoppingBasket', color: '#0f766e' },
  { name: 'Makan & Minum', type: 'expense', icon: 'UtensilsCrossed', color: '#b45309' },
  { name: 'Transportasi', type: 'expense', icon: 'Car', color: '#0369a1' },
  { name: 'Listrik & Air', type: 'expense', icon: 'Zap', color: '#ca8a04' },
  { name: 'Internet & Pulsa', type: 'expense', icon: 'Wifi', color: '#4338ca' },
  { name: 'Rumah & Sewa', type: 'expense', icon: 'Home', color: '#334155' },
  { name: 'Kesehatan', type: 'expense', icon: 'HeartPulse', color: '#be123c' },
  { name: 'Pendidikan', type: 'expense', icon: 'GraduationCap', color: '#1d4ed8' },
  { name: 'Kebutuhan Anak', type: 'expense', icon: 'Baby', color: '#0d9488' },
  { name: 'Belanja Pribadi', type: 'expense', icon: 'ShoppingBag', color: '#9f1239' },
  { name: 'Lainnya', type: 'expense', icon: 'Tag', color: '#475569' },
  // Pemasukan
  { name: 'Gaji', type: 'income', icon: 'Briefcase', color: '#047857' },
  { name: 'Usaha / Sampingan', type: 'income', icon: 'BadgeDollarSign', color: '#0f766e' },
  { name: 'Bonus / THR', type: 'income', icon: 'Gift', color: '#b45309' },
  { name: 'Investasi', type: 'income', icon: 'TrendingUp', color: '#0369a1' },
  { name: 'Pemasukan Lain', type: 'income', icon: 'Wallet', color: '#475569' },
];
