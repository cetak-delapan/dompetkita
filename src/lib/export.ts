import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { Category, Transaction, Wallet } from '../types';
import { formatDateId, formatRupiah } from './format';

function csvEscape(value: string | number | undefined): string {
  const str = String(value ?? '');
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportTransactionsCSV(params: {
  transactions: Transaction[];
  wallets: Wallet[];
  categories: Category[];
  periodLabel: string;
  familyName: string;
}) {
  const walletMap = new Map(params.wallets.map((w) => [w.id, w.name]));
  const catMap = new Map(params.categories.map((c) => [c.id, c.name]));

  const headers = [
    'Tanggal',
    'Jenis',
    'Nominal (Rp)',
    'Dompet Sumber',
    'Dompet Tujuan',
    'Kategori',
    'Catatan',
    'Diinput Oleh',
  ];

  const rows = params.transactions.map((tx) => [
    tx.date,
    tx.type === 'income' ? 'Pemasukan' : tx.type === 'expense' ? 'Pengeluaran' : 'Transfer',
    tx.amount,
    walletMap.get(tx.walletId) ?? '-',
    tx.toWalletId ? (walletMap.get(tx.toWalletId) ?? '-') : '-',
    tx.type === 'transfer' ? 'Transfer Antar Dompet' : (catMap.get(tx.categoryId ?? '') ?? 'Lainnya'),
    tx.note || '-',
    tx.createdByName || '-',
  ]);

  const csvContent =
    '\uFEFF' +
    [headers, ...rows].map((row) => row.map(csvEscape).join(',')).join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const safePeriod = params.periodLabel.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  link.href = url;
  link.download = `dompetkami-${params.familyName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${safePeriod}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportTransactionsPDF(params: {
  transactions: Transaction[];
  wallets: Wallet[];
  categories: Category[];
  periodLabel: string;
  familyName: string;
  totalIncome: number;
  totalExpense: number;
}) {
  const walletMap = new Map(params.wallets.map((w) => [w.id, w.name]));
  const catMap = new Map(params.categories.map((c) => [c.id, c.name]));

  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });

  doc.setFillColor(15, 118, 110);
  doc.rect(0, 0, doc.internal.pageSize.getWidth(), 78, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.text('DompetKami', 40, 34);
  doc.setFontSize(11);
  doc.text(`Laporan Keuangan: ${params.familyName}`, 40, 52);
  doc.text(`Periode: ${params.periodLabel}`, 40, 67);

  const net = params.totalIncome - params.totalExpense;
  doc.setTextColor(16, 32, 39);
  doc.setFontSize(10);
  doc.text(`Total Pemasukan: ${formatRupiah(params.totalIncome)}`, 40, 102);
  doc.text(`Total Pengeluaran: ${formatRupiah(params.totalExpense)}`, 220, 102);
  doc.text(`Selisih: ${formatRupiah(net, { signed: true })}`, 405, 102);

  const body = params.transactions.map((tx) => [
    formatDateId(tx.date, 'dd/MM/yyyy'),
    tx.type === 'income' ? 'Masuk' : tx.type === 'expense' ? 'Keluar' : 'Transfer',
    tx.type === 'transfer'
      ? `${walletMap.get(tx.walletId) ?? '-'} ke ${walletMap.get(tx.toWalletId ?? '') ?? '-'}`
      : (walletMap.get(tx.walletId) ?? '-'),
    tx.type === 'transfer' ? 'Transfer' : (catMap.get(tx.categoryId ?? '') ?? 'Lainnya'),
    tx.note || '-',
    tx.createdByName || '-',
    formatRupiah(tx.amount),
  ]);

  autoTable(doc, {
    startY: 118,
    head: [['Tanggal', 'Jenis', 'Dompet', 'Kategori', 'Catatan', 'Oleh', 'Nominal']],
    body,
    styles: { fontSize: 8.5, cellPadding: 5 },
    headStyles: { fillColor: [15, 118, 110], textColor: 255 },
    columnStyles: {
      6: { halign: 'right' },
    },
    alternateRowStyles: { fillColor: [245, 247, 248] },
  });

  const safePeriod = params.periodLabel.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  doc.save(`dompetkami-laporan-${safePeriod}.pdf`);
}
