import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
  type User as FirebaseUser,
} from 'firebase/auth';
import { auth, googleAuthProvider } from '../lib/firebase';
import type { HospitalBootstrap, StaffUser } from '../types/hospital';

interface HospitalContextValue {
  data: HospitalBootstrap | null;
  loading: boolean;
  error: string | null;
  refreshBootstrap: () => Promise<void>;
  firebaseUser: FirebaseUser | null;
  staffUser: StaffUser | null;
  authLoading: boolean;
  authError: string | null;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  getIdToken: () => Promise<string | null>;
  refreshStaffProfile: () => Promise<void>;
}

const HospitalContext = createContext<HospitalContextValue | undefined>(
  undefined
);

export const HospitalProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [data, setData] = useState<HospitalBootstrap | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [staffUser, setStaffUser] = useState<StaffUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const refreshBootstrap = useCallback(async () => {
    try {
      setError(null);
      const res = await fetch('/api/public/bootstrap');
      if (!res.ok) {
        throw new Error('Failed to load hospital information.');
      }
      const json: HospitalBootstrap = await res.json();
      setData(json);
    } catch (err: any) {
      setError(err?.message || 'Unable to connect to hospital services.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshBootstrap();
  }, [refreshBootstrap]);

  const syncStaffProfile = useCallback(async (user: FirebaseUser | null) => {
    if (!user) {
      setStaffUser(null);
      setAuthLoading(false);
      return;
    }
    try {
      setAuthError(null);
      const token = await user.getIdToken();
      const res = await fetch('/api/admin/me', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || 'Unable to verify staff session.');
      }
      const json = await res.json();
      setStaffUser(json.user);
    } catch (err: any) {
      setAuthError(err?.message || 'Authentication verification failed.');
      setStaffUser(null);
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      syncStaffProfile(user);
    });
    return () => unsub();
  }, [syncStaffProfile]);

  const signInWithGoogle = useCallback(async () => {
    try {
      setAuthError(null);
      setAuthLoading(true);
      await signInWithPopup(auth, googleAuthProvider);
    } catch (err: any) {
      setAuthError(err?.message || 'Google sign-in was cancelled or failed.');
      setAuthLoading(false);
    }
  }, []);

  const signOut = useCallback(async () => {
    await firebaseSignOut(auth);
    setStaffUser(null);
  }, []);

  const getIdToken = useCallback(async () => {
    if (!auth.currentUser) return null;
    return auth.currentUser.getIdToken();
  }, []);

  const refreshStaffProfile = useCallback(async () => {
    if (auth.currentUser) {
      await syncStaffProfile(auth.currentUser);
    }
  }, [syncStaffProfile]);

  return (
    <HospitalContext.Provider
      value={{
        data,
        loading,
        error,
        refreshBootstrap,
        firebaseUser,
        staffUser,
        authLoading,
        authError,
        signInWithGoogle,
        signOut,
        getIdToken,
        refreshStaffProfile,
      }}
    >
      {children}
    </HospitalContext.Provider>
  );
};

export function useHospital() {
  const ctx = useContext(HospitalContext);
  if (!ctx) {
    throw new Error('useHospital must be used inside HospitalProvider');
  }
  return ctx;
}
