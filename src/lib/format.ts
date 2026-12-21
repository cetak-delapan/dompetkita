import { format, parseISO, isValid } from 'date-fns';
import { id as idLocale } from 'date-fns/locale';

export function formatRupiah(amount: number, options?: { hidden?: boolean; compact?: boolean; signed?: boolean }): string {
  if (options?.hidden) return 'Rp ••••••';
  const abs = Math.abs(Math.round(amount));
  const prefix = options?.signed ? (amount > 0 ? '+' : amount < 0 ? '-' : '') : amount < 0 ? '-' : '';

  if (options?.compact) {
    if (abs >= 1_000_000_000) return `${prefix}Rp ${(abs / 1_000_000_000).toFixed(1).replace('.', ',')}M`;
    if (abs >= 1_000_000) return `${prefix}Rp ${(abs / 1_000_000).toFixed(1).replace('.', ',')}jt`;
    if (abs >= 1_000) return `${prefix}Rp ${Math.round(abs / 1_000)}rb`;
  }

  return `${prefix}Rp ${new Intl.NumberFormat('id-ID').format(abs)}`;
}

export function formatNumberInput(value: string | number): string {
  const digits = String(value).replace(/\D/g, '');
  if (!digits) return '';
  return new Intl.NumberFormat('id-ID').format(Number(digits));
}

export function parseNumberInput(value: string): number {
  const digits = value.replace(/\D/g, '');
  return digits ? Number(digits) : 0;
}

export function todayISO(): string {
  return format(new Date(), 'yyyy-MM-dd');
}

export function currentMonthKey(): string {
  return format(new Date(), 'yyyy-MM');
}

export function formatDateId(dateStr?: string, pattern = 'dd MMM yyyy'): string {
  if (!dateStr) return '-';
  const parsed = parseISO(dateStr);
  if (!isValid(parsed)) return dateStr;
  return format(parsed, pattern, { locale: idLocale });
}

export function formatMonthLabel(monthKey: string): string {
  const parsed = parseISO(`${monthKey}-01`);
  if (!isValid(parsed)) return monthKey;
  return format(parsed, 'MMMM yyyy', { locale: idLocale });
}

export function generateInviteCode(length = 6): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

export function getInitials(name?: string): string {
  if (!name) return 'DK';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
