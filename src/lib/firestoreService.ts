import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  increment,
  setDoc,
  updateDoc,
  writeBatch,
  type UpdateData,
  type DocumentData,
} from 'firebase/firestore';
import { db } from './firebase';
import { DEFAULT_CATEGORIES, DEFAULT_WALLETS } from './defaults';
import { generateInviteCode } from './format';
import type {
  Budget,
  Category,
  DebtRecord,
  Family,
  FamilyRole,
  RecurringBill,
  SavingsGoal,
  Transaction,
  TransactionType,
  Wallet,
} from '../types';

function requireDb() {
  if (!db) throw new Error('Firebase belum dikonfigurasi. Lengkapi file .env terlebih dahulu.');
  return db;
}

export async function createFamilyForUser(params: {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  familyName: string;
}): Promise<{ familyId: string; inviteCode: string }> {
  const firestore = requireDb();
  const familyRef = doc(collection(firestore, 'families'));
  const inviteCode = generateInviteCode(6);
  const now = new Date().toISOString();

  // Batch 1: buat dokumen keluarga, anggota admin, dan kode undangan terlebih dahulu
  const batch = writeBatch(firestore);
  batch.set(familyRef, {
    name: params.familyName.trim(),
    inviteCode,
    createdBy: params.uid,
    currency: 'IDR',
    createdAt: now,
  });
  batch.set(doc(firestore, 'families', familyRef.id, 'members', params.uid), {
    displayName: params.displayName,
    email: params.email,
    photoURL: params.photoURL ?? '',
    role: 'admin' satisfies FamilyRole,
    joinedAt: now,
  });
  batch.set(doc(firestore, 'inviteCodes', inviteCode), {
    familyId: familyRef.id,
    familyName: params.familyName.trim(),
    createdBy: params.uid,
    createdAt: now,
  });
  await batch.commit();

  // Batch 2: seed dompet awal dan kategori default Indonesia
  const seedBatch = writeBatch(firestore);
  for (const w of DEFAULT_WALLETS) {
    const wRef = doc(collection(firestore, 'families', familyRef.id, 'wallets'));
    seedBatch.set(wRef, {
      ...w,
      balance: 0,
      initialBalance: 0,
      createdAt: now,
    });
  }
  for (const c of DEFAULT_CATEGORIES) {
    const cRef = doc(collection(firestore, 'families', familyRef.id, 'categories'));
    seedBatch.set(cRef, {
      ...c,
      createdAt: now,
    });
  }
  await seedBatch.commit();

  // Step 3: tautkan familyId ke profil user setelah dokumen keluarga & member tersimpan di server
  // agar listener DataProvider tidak mengalami race condition permission error
  await setDoc(
    doc(firestore, 'users', params.uid),
    {
      email: params.email,
      displayName: params.displayName,
      photoURL: params.photoURL ?? '',
      familyId: familyRef.id,
      updatedAt: now,
    },
    { merge: true }
  );

  return { familyId: familyRef.id, inviteCode };
}

export async function joinFamilyByInviteCode(params: {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  inviteCode: string;
}): Promise<{ familyId: string; familyName: string }> {
  const firestore = requireDb();
  const normalizedCode = params.inviteCode.trim().toUpperCase();
  if (normalizedCode.length < 4) {
    throw new Error('Kode undangan tidak valid.');
  }

  const codeSnap = await getDoc(doc(firestore, 'inviteCodes', normalizedCode));
  if (!codeSnap.exists()) {
    throw new Error('Kode undangan tidak ditemukan atau sudah tidak berlaku.');
  }

  const codeData = codeSnap.data() as { familyId: string; familyName?: string };
  const now = new Date().toISOString();

  // Commit keanggotaan terlebih dahulu sebelum menautkan familyId di profil user
  await setDoc(doc(firestore, 'families', codeData.familyId, 'members', params.uid), {
    displayName: params.displayName,
    email: params.email,
    photoURL: params.photoURL ?? '',
    role: 'member' satisfies FamilyRole,
    inviteCode: normalizedCode,
    joinedAt: now,
  });
  await setDoc(
    doc(firestore, 'users', params.uid),
    {
      email: params.email,
      displayName: params.displayName,
      photoURL: params.photoURL ?? '',
      familyId: codeData.familyId,
      updatedAt: now,
    },
    { merge: true }
  );

  return { familyId: codeData.familyId, familyName: codeData.familyName ?? 'Keluarga' };
}

export async function regenerateInviteCode(family: Family, uid: string): Promise<string> {
  const firestore = requireDb();
  const newCode = generateInviteCode(6);
  const now = new Date().toISOString();

  const batch = writeBatch(firestore);
  if (family.inviteCode) {
    batch.delete(doc(firestore, 'inviteCodes', family.inviteCode));
  }
  batch.set(doc(firestore, 'inviteCodes', newCode), {
    familyId: family.id,
    familyName: family.name,
    createdBy: uid,
    createdAt: now,
  });
  batch.update(doc(firestore, 'families', family.id), {
    inviteCode: newCode,
  });
  await batch.commit();
  return newCode;
}

export async function updateFamilyName(familyId: string, name: string) {
  const firestore = requireDb();
  await updateDoc(doc(firestore, 'families', familyId), { name: name.trim() });
}

export async function removeFamilyMember(familyId: string, memberUid: string) {
  const firestore = requireDb();
  await deleteDoc(doc(firestore, 'families', familyId, 'members', memberUid));
}

export async function updateMemberRole(familyId: string, memberUid: string, role: FamilyRole) {
  const firestore = requireDb();
  await updateDoc(doc(firestore, 'families', familyId, 'members', memberUid), { role });
}

export async function updateUserProfileName(uid: string, displayName: string, familyId?: string | null) {
  const firestore = requireDb();
  const clean = displayName.trim();
  const batch = writeBatch(firestore);
  batch.set(
    doc(firestore, 'users', uid),
    { displayName: clean, updatedAt: new Date().toISOString() },
    { merge: true }
  );
  if (familyId) {
    batch.update(doc(firestore, 'families', familyId, 'members', uid), { displayName: clean });
  }
  await batch.commit();
}

// ---------- WALLETS ----------
export async function addWallet(familyId: string, data: Omit<Wallet, 'id' | 'createdAt' | 'balance'>) {
  const firestore = requireDb();
  await addDoc(collection(firestore, 'families', familyId, 'wallets'), {
    name: data.name.trim(),
    type: data.type,
    initialBalance: data.initialBalance,
    balance: data.initialBalance,
    color: data.color,
    icon: data.icon,
    accountNumber: data.accountNumber?.trim() ?? '',
    createdAt: new Date().toISOString(),
  });
}

export async function updateWallet(familyId: string, wallet: Wallet, updates: Partial<Omit<Wallet, 'id' | 'createdAt'>>) {
  const firestore = requireDb();
  const payload: UpdateData<DocumentData> = { ...updates };
  if (typeof updates.initialBalance === 'number' && updates.initialBalance !== wallet.initialBalance) {
    const diff = updates.initialBalance - wallet.initialBalance;
    payload.balance = increment(diff);
  }
  await updateDoc(doc(firestore, 'families', familyId, 'wallets', wallet.id), payload);
}

export async function deleteWallet(familyId: string, walletId: string) {
  const firestore = requireDb();
  await deleteDoc(doc(firestore, 'families', familyId, 'wallets', walletId));
}

// ---------- CATEGORIES ----------
export async function addCategory(familyId: string, data: Omit<Category, 'id' | 'createdAt'>) {
  const firestore = requireDb();
  await addDoc(collection(firestore, 'families', familyId, 'categories'), {
    ...data,
    name: data.name.trim(),
    createdAt: new Date().toISOString(),
  });
}

export async function updateCategory(familyId: string, categoryId: string, data: Partial<Omit<Category, 'id' | 'createdAt'>>) {
  const firestore = requireDb();
  await updateDoc(doc(firestore, 'families', familyId, 'categories', categoryId), data);
}

export async function deleteCategory(familyId: string, categoryId: string) {
  const firestore = requireDb();
  await deleteDoc(doc(firestore, 'families', familyId, 'categories', categoryId));
}

// ---------- TRANSACTIONS (atomic wallet balance sync, offline-safe with writeBatch + increment) ----------
function applyTxDelta(
  batch: ReturnType<typeof writeBatch>,
  familyId: string,
  tx: { type: TransactionType; amount: number; walletId: string; toWalletId?: string },
  multiplier: 1 | -1
) {
  const firestore = requireDb();
  if (tx.type === 'income') {
    batch.update(doc(firestore, 'families', familyId, 'wallets', tx.walletId), {
      balance: increment(tx.amount * multiplier),
    });
  } else if (tx.type === 'expense') {
    batch.update(doc(firestore, 'families', familyId, 'wallets', tx.walletId), {
      balance: increment(-tx.amount * multiplier),
    });
  } else if (tx.type === 'transfer' && tx.toWalletId) {
    batch.update(doc(firestore, 'families', familyId, 'wallets', tx.walletId), {
      balance: increment(-tx.amount * multiplier),
    });
    batch.update(doc(firestore, 'families', familyId, 'wallets', tx.toWalletId), {
      balance: increment(tx.amount * multiplier),
    });
  }
}

export async function createTransaction(
  familyId: string,
  data: Omit<Transaction, 'id' | 'createdAt'>,
  options?: { recurringPaidMonth?: string }
) {
  const firestore = requireDb();
  const txRef = doc(collection(firestore, 'families', familyId, 'transactions'));
  const batch = writeBatch(firestore);

  batch.set(txRef, {
    type: data.type,
    amount: data.amount,
    walletId: data.walletId,
    toWalletId: data.toWalletId ?? null,
    categoryId: data.categoryId ?? null,
    note: data.note.trim(),
    date: data.date,
    createdBy: data.createdBy,
    createdByName: data.createdByName,
    createdAt: new Date().toISOString(),
    recurringId: data.recurringId ?? null,
    goalId: data.goalId ?? null,
    debtId: data.debtId ?? null,
  });

  applyTxDelta(batch, familyId, data, 1);

  if (data.recurringId && options?.recurringPaidMonth) {
    batch.update(doc(firestore, 'families', familyId, 'recurring', data.recurringId), {
      lastPaidMonth: options.recurringPaidMonth,
    });
  }

  await batch.commit();
}

export async function updateTransaction(
  familyId: string,
  oldTx: Transaction,
  newData: Pick<Transaction, 'type' | 'amount' | 'walletId' | 'toWalletId' | 'categoryId' | 'note' | 'date'>
) {
  const firestore = requireDb();
  const batch = writeBatch(firestore);

  // Reverse old balance effect, then apply new balance effect atomically
  applyTxDelta(batch, familyId, oldTx, -1);
  applyTxDelta(batch, familyId, newData, 1);

  batch.update(doc(firestore, 'families', familyId, 'transactions', oldTx.id), {
    type: newData.type,
    amount: newData.amount,
    walletId: newData.walletId,
    toWalletId: newData.toWalletId ?? null,
    categoryId: newData.categoryId ?? null,
    note: newData.note.trim(),
    date: newData.date,
  });

  await batch.commit();
}

export async function deleteTransaction(familyId: string, tx: Transaction) {
  const firestore = requireDb();
  const batch = writeBatch(firestore);
  applyTxDelta(batch, familyId, tx, -1);
  batch.delete(doc(firestore, 'families', familyId, 'transactions', tx.id));
  await batch.commit();
}

// ---------- SAVINGS GOALS ----------
export async function addGoal(familyId: string, data: Omit<SavingsGoal, 'id' | 'createdAt'>) {
  const firestore = requireDb();
  await addDoc(collection(firestore, 'families', familyId, 'goals'), {
    name: data.name.trim(),
    targetAmount: data.targetAmount,
    currentAmount: data.currentAmount,
    deadline: data.deadline ?? null,
    color: data.color,
    icon: data.icon,
    note: data.note?.trim() ?? '',
    createdAt: new Date().toISOString(),
  });
}

export async function updateGoal(familyId: string, goalId: string, data: Partial<Omit<SavingsGoal, 'id' | 'createdAt'>>) {
  const firestore = requireDb();
  await updateDoc(doc(firestore, 'families', familyId, 'goals', goalId), data);
}

export async function deleteGoal(familyId: string, goalId: string) {
  const firestore = requireDb();
  await deleteDoc(doc(firestore, 'families', familyId, 'goals', goalId));
}

export async function adjustGoalProgress(params: {
  familyId: string;
  goal: SavingsGoal;
  amount: number;
  direction: 'deposit' | 'withdraw';
  walletId?: string;
  userId: string;
  userName: string;
  date: string;
}) {
  const firestore = requireDb();
  const batch = writeBatch(firestore);
  const delta = params.direction === 'deposit' ? params.amount : -params.amount;

  batch.update(doc(firestore, 'families', params.familyId, 'goals', params.goal.id), {
    currentAmount: Math.max(0, params.goal.currentAmount + delta),
  });

  if (params.walletId) {
    const txRef = doc(collection(firestore, 'families', params.familyId, 'transactions'));
    const txType: TransactionType = params.direction === 'deposit' ? 'expense' : 'income';
    batch.set(txRef, {
      type: txType,
      amount: params.amount,
      walletId: params.walletId,
      toWalletId: null,
      categoryId: null,
      note:
        params.direction === 'deposit'
          ? `Setor tabungan: ${params.goal.name}`
          : `Tarik tabungan: ${params.goal.name}`,
      date: params.date,
      createdBy: params.userId,
      createdByName: params.userName,
      createdAt: new Date().toISOString(),
      goalId: params.goal.id,
    });
    batch.update(doc(firestore, 'families', params.familyId, 'wallets', params.walletId), {
      balance: increment(params.direction === 'deposit' ? -params.amount : params.amount),
    });
  }

  await batch.commit();
}

// ---------- BUDGETS ----------
export async function upsertBudget(familyId: string, data: Omit<Budget, 'id' | 'createdAt'>, existingId?: string) {
  const firestore = requireDb();
  if (existingId) {
    await updateDoc(doc(firestore, 'families', familyId, 'budgets', existingId), {
      limitAmount: data.limitAmount,
      categoryId: data.categoryId,
      monthKey: data.monthKey,
    });
  } else {
    await addDoc(collection(firestore, 'families', familyId, 'budgets'), {
      ...data,
      createdAt: new Date().toISOString(),
    });
  }
}

export async function deleteBudget(familyId: string, budgetId: string) {
  const firestore = requireDb();
  await deleteDoc(doc(firestore, 'families', familyId, 'budgets', budgetId));
}

// ---------- RECURRING BILLS ----------
export async function addRecurring(familyId: string, data: Omit<RecurringBill, 'id' | 'createdAt'>) {
  const firestore = requireDb();
  await addDoc(collection(firestore, 'families', familyId, 'recurring'), {
    name: data.name.trim(),
    type: data.type,
    amount: data.amount,
    walletId: data.walletId,
    categoryId: data.categoryId,
    dueDay: data.dueDay,
    lastPaidMonth: data.lastPaidMonth ?? null,
    note: data.note?.trim() ?? '',
    createdAt: new Date().toISOString(),
  });
}

export async function updateRecurring(familyId: string, id: string, data: Partial<Omit<RecurringBill, 'id' | 'createdAt'>>) {
  const firestore = requireDb();
  await updateDoc(doc(firestore, 'families', familyId, 'recurring', id), data);
}

export async function deleteRecurring(familyId: string, id: string) {
  const firestore = requireDb();
  await deleteDoc(doc(firestore, 'families', familyId, 'recurring', id));
}

// ---------- DEBTS & RECEIVABLES ----------
export async function addDebt(familyId: string, data: Omit<DebtRecord, 'id' | 'createdAt'>) {
  const firestore = requireDb();
  await addDoc(collection(firestore, 'families', familyId, 'debts'), {
    type: data.type,
    personName: data.personName.trim(),
    amount: data.amount,
    remainingAmount: data.remainingAmount,
    dueDate: data.dueDate ?? null,
    note: data.note?.trim() ?? '',
    status: data.status,
    createdBy: data.createdBy,
    createdByName: data.createdByName,
    createdAt: new Date().toISOString(),
  });
}

export async function settleDebt(params: {
  familyId: string;
  debt: DebtRecord;
  payAmount: number;
  walletId?: string;
  userId: string;
  userName: string;
  date: string;
}) {
  const firestore = requireDb();
  const batch = writeBatch(firestore);
  const newRemaining = Math.max(0, params.debt.remainingAmount - params.payAmount);
  batch.update(doc(firestore, 'families', params.familyId, 'debts', params.debt.id), {
    remainingAmount: newRemaining,
    status: newRemaining === 0 ? 'paid' : 'active',
  });

  if (params.walletId) {
    const txRef = doc(collection(firestore, 'families', params.familyId, 'transactions'));
    const txType: TransactionType = params.debt.type === 'debt' ? 'expense' : 'income';
    batch.set(txRef, {
      type: txType,
      amount: params.payAmount,
      walletId: params.walletId,
      toWalletId: null,
      categoryId: null,
      note:
        params.debt.type === 'debt'
          ? `Bayar hutang ke ${params.debt.personName}`
          : `Terima pelunasan dari ${params.debt.personName}`,
      date: params.date,
      createdBy: params.userId,
      createdByName: params.userName,
      createdAt: new Date().toISOString(),
      debtId: params.debt.id,
    });
    batch.update(doc(firestore, 'families', params.familyId, 'wallets', params.walletId), {
      balance: increment(txType === 'income' ? params.payAmount : -params.payAmount),
    });
  }

  await batch.commit();
}

export async function deleteDebt(familyId: string, debtId: string) {
  const firestore = requireDb();
  await deleteDoc(doc(firestore, 'families', familyId, 'debts', debtId));
}
