import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { collection, doc, onSnapshot, orderBy, query } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuth } from './AuthContext';
import type {
  Budget,
  Category,
  DebtRecord,
  Family,
  FamilyMember,
  RecurringBill,
  SavingsGoal,
  Transaction,
  Wallet,
} from '../types';

interface DataContextValue {
  family: Family | null;
  members: FamilyMember[];
  currentMember: FamilyMember | null;
  wallets: Wallet[];
  categories: Category[];
  transactions: Transaction[];
  goals: SavingsGoal[];
  budgets: Budget[];
  recurring: RecurringBill[];
  debts: DebtRecord[];
  loading: boolean;
  error: string | null;
  isOnline: boolean;
  hasPendingWrites: boolean;
  totalBalance: number;
  clearError: () => void;
}

const DataContext = createContext<DataContextValue | null>(null);

export function DataProvider({ children }: { children: ReactNode }) {
  const { user, profile } = useAuth();
  const familyId = profile?.familyId ?? null;

  const [family, setFamily] = useState<Family | null>(null);
  const [members, setMembers] = useState<FamilyMember[]>([]);
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [goals, setGoals] = useState<SavingsGoal[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [recurring, setRecurring] = useState<RecurringBill[]>([]);
  const [debts, setDebts] = useState<DebtRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [hasPendingWrites, setHasPendingWrites] = useState<boolean>(false);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  useEffect(() => {
    if (!db || !familyId || !user) {
      setFamily(null);
      setMembers([]);
      setWallets([]);
      setCategories([]);
      setTransactions([]);
      setGoals([]);
      setBudgets([]);
      setRecurring([]);
      setDebts([]);
      setLoading(false);
      setError(null);
      return;
    }

    setLoading(true);
    setError(null);

    const ready = { family: false, wallets: false, tx: false };
    const markReady = (key: keyof typeof ready) => {
      ready[key] = true;
      if (ready.family && ready.wallets && ready.tx) {
        setLoading(false);
      }
    };

    const handleError = (err: Error) => {
      setError(`Gagal menyinkronkan data: ${err.message}`);
      setLoading(false);
    };

    const unsubs = [
      onSnapshot(
        doc(db, 'families', familyId),
        (snap) => {
          if (snap.exists()) {
            setFamily({ id: snap.id, ...(snap.data() as Omit<Family, 'id'>) });
          } else {
            setFamily(null);
          }
          markReady('family');
        },
        handleError
      ),
      onSnapshot(
        collection(db, 'families', familyId, 'members'),
        (snap) => {
          setMembers(
            snap.docs.map((d) => ({
              uid: d.id,
              ...(d.data() as Omit<FamilyMember, 'uid'>),
            }))
          );
        },
        handleError
      ),
      onSnapshot(
        query(collection(db, 'families', familyId, 'wallets'), orderBy('createdAt', 'asc')),
        (snap) => {
          setWallets(
            snap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<Wallet, 'id'>),
            }))
          );
          markReady('wallets');
        },
        handleError
      ),
      onSnapshot(
        query(collection(db, 'families', familyId, 'categories'), orderBy('name', 'asc')),
        (snap) => {
          setCategories(
            snap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<Category, 'id'>),
            }))
          );
        },
        handleError
      ),
      onSnapshot(
        query(collection(db, 'families', familyId, 'transactions'), orderBy('date', 'desc')),
        { includeMetadataChanges: true },
        (snap) => {
          setHasPendingWrites(snap.metadata.hasPendingWrites);
          const list = snap.docs
            .map((d) => ({
              id: d.id,
              ...(d.data() as Omit<Transaction, 'id'>),
            }))
            .sort((a, b) => {
              if (a.date !== b.date) return b.date.localeCompare(a.date);
              return (b.createdAt ?? '').localeCompare(a.createdAt ?? '');
            });
          setTransactions(list);
          markReady('tx');
        },
        handleError
      ),
      onSnapshot(
        query(collection(db, 'families', familyId, 'goals'), orderBy('createdAt', 'desc')),
        (snap) => {
          setGoals(
            snap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<SavingsGoal, 'id'>),
            }))
          );
        },
        handleError
      ),
      onSnapshot(
        collection(db, 'families', familyId, 'budgets'),
        (snap) => {
          setBudgets(
            snap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<Budget, 'id'>),
            }))
          );
        },
        handleError
      ),
      onSnapshot(
        query(collection(db, 'families', familyId, 'recurring'), orderBy('dueDay', 'asc')),
        (snap) => {
          setRecurring(
            snap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<RecurringBill, 'id'>),
            }))
          );
        },
        handleError
      ),
      onSnapshot(
        query(collection(db, 'families', familyId, 'debts'), orderBy('createdAt', 'desc')),
        (snap) => {
          setDebts(
            snap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<DebtRecord, 'id'>),
            }))
          );
        },
        handleError
      ),
    ];

    return () => {
      unsubs.forEach((fn) => fn());
    };
  }, [familyId, user]);

  const currentMember = useMemo(
    () => members.find((m) => m.uid === user?.uid) ?? null,
    [members, user?.uid]
  );

  const totalBalance = useMemo(
    () => wallets.reduce((sum, w) => sum + (Number(w.balance) || 0), 0),
    [wallets]
  );

  return (
    <DataContext.Provider
      value={{
        family,
        members,
        currentMember,
        wallets,
        categories,
        transactions,
        goals,
        budgets,
        recurring,
        debts,
        loading,
        error,
        isOnline,
        hasPendingWrites,
        totalBalance,
        clearError: () => setError(null),
      }}
    >
      {children}
    </DataContext.Provider>
  );
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used inside DataProvider');
  return ctx;
}
