export type WalletType = 'cash' | 'bank' | 'ewallet' | 'savings';

export type TransactionType = 'income' | 'expense' | 'transfer';

export type CategoryType = 'income' | 'expense';

export type DebtType = 'debt' | 'receivable';

export type DebtStatus = 'active' | 'paid';

export type FamilyRole = 'admin' | 'member';

export type ThemeMode = 'light' | 'dark' | 'system';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  familyId?: string | null;
  updatedAt?: string;
}

export interface Family {
  id: string;
  name: string;
  inviteCode: string;
  createdBy: string;
  currency: string;
  createdAt: string;
}

export interface FamilyMember {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  role: FamilyRole;
  joinedAt: string;
  inviteCode?: string;
}

export interface Wallet {
  id: string;
  name: string;
  type: WalletType;
  balance: number;
  initialBalance: number;
  color: string;
  icon: string;
  accountNumber?: string;
  createdAt: string;
}

export interface Category {
  id: string;
  name: string;
  type: CategoryType;
  icon: string;
  color: string;
  createdAt: string;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  walletId: string;
  toWalletId?: string;
  categoryId?: string;
  note: string;
  date: string; // YYYY-MM-DD
  createdBy: string;
  createdByName: string;
  createdAt: string; // ISO string
  recurringId?: string;
  goalId?: string;
  debtId?: string;
}

export interface SavingsGoal {
  id: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  deadline?: string; // YYYY-MM-DD
  color: string;
  icon: string;
  note?: string;
  createdAt: string;
}

export interface Budget {
  id: string;
  categoryId: string;
  monthKey: string; // YYYY-MM
  limitAmount: number;
  createdAt: string;
}

export interface RecurringBill {
  id: string;
  name: string;
  type: 'income' | 'expense';
  amount: number;
  walletId: string;
  categoryId: string;
  dueDay: number; // 1-31
  lastPaidMonth?: string; // YYYY-MM
  note?: string;
  createdAt: string;
}

export interface DebtRecord {
  id: string;
  type: DebtType;
  personName: string;
  amount: number;
  remainingAmount: number;
  dueDate?: string; // YYYY-MM-DD
  note?: string;
  status: DebtStatus;
  createdBy: string;
  createdByName: string;
  createdAt: string;
}
