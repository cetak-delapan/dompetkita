import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import { auth, db, googleProvider, isFirebaseConfigured } from '../lib/firebase';
import type { UserProfile } from '../types';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  configured: boolean;
  loginWithGoogle: () => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(isFirebaseConfigured);

  useEffect(() => {
    if (!auth || !db) {
      setLoading(false);
      return;
    }

    let unsubProfile: (() => void) | undefined;

    const unsubAuth = onAuthStateChanged(auth, (fbUser) => {
      if (unsubProfile) {
        unsubProfile();
        unsubProfile = undefined;
      }

      setUser(fbUser);
      if (!fbUser) {
        setProfile(null);
        setLoading(false);
        return;
      }

      const userRef = doc(db!, 'users', fbUser.uid);
      unsubProfile = onSnapshot(
        userRef,
        (snap) => {
          if (snap.exists()) {
            const data = snap.data();
            setProfile({
              uid: fbUser.uid,
              email: data.email ?? fbUser.email ?? '',
              displayName: data.displayName ?? fbUser.displayName ?? 'Pengguna',
              photoURL: data.photoURL ?? fbUser.photoURL ?? '',
              familyId: data.familyId ?? null,
              updatedAt: data.updatedAt,
            });
          } else {
            setProfile({
              uid: fbUser.uid,
              email: fbUser.email ?? '',
              displayName: fbUser.displayName ?? fbUser.email?.split('@')[0] ?? 'Pengguna',
              photoURL: fbUser.photoURL ?? '',
              familyId: null,
            });
          }
          setLoading(false);
        },
        () => {
          setProfile({
            uid: fbUser.uid,
            email: fbUser.email ?? '',
            displayName: fbUser.displayName ?? fbUser.email?.split('@')[0] ?? 'Pengguna',
            photoURL: fbUser.photoURL ?? '',
            familyId: null,
          });
          setLoading(false);
        }
      );
    });

    return () => {
      unsubAuth();
      if (unsubProfile) unsubProfile();
    };
  }, []);

  const loginWithGoogle = async () => {
    if (!auth || !db) throw new Error('Firebase belum dikonfigurasi.');
    const cred = await signInWithPopup(auth, googleProvider);
    await setDoc(
      doc(db, 'users', cred.user.uid),
      {
        email: cred.user.email ?? '',
        displayName: cred.user.displayName ?? 'Pengguna',
        photoURL: cred.user.photoURL ?? '',
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );
  };

  const loginWithEmail = async (email: string, password: string) => {
    if (!auth) throw new Error('Firebase belum dikonfigurasi.');
    await signInWithEmailAndPassword(auth, email.trim(), password);
  };

  const registerWithEmail = async (name: string, email: string, password: string) => {
    if (!auth || !db) throw new Error('Firebase belum dikonfigurasi.');
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    await updateProfile(cred.user, { displayName: name.trim() });
    await setDoc(
      doc(db, 'users', cred.user.uid),
      {
        email: email.trim(),
        displayName: name.trim(),
        photoURL: '',
        familyId: null,
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );
  };

  const logout = async () => {
    if (!auth) return;
    await signOut(auth);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        configured: isFirebaseConfigured,
        loginWithGoogle,
        loginWithEmail,
        registerWithEmail,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
