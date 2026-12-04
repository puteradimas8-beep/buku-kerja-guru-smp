import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '@/src/lib/firebase';
import {
  clampStr,
  MAX_LENGTHS,
  normalizeTeacherName,
  sanitizeId,
  SCHOOL_ID,
} from '@/src/lib/validation';
import type { UserProfile, UserRole, ViewMode } from '@/src/types';

const BOOTSTRAPPED_ADMIN_EMAIL = 'istanto60@guru.smp.belajar.id';

interface AuthContextValue {
  firebaseUser: User | null;
  profile: UserProfile | null;
  isAuthReady: boolean;
  isLoadingAuth: boolean;
  authError: string | null;
  isAdmin: boolean;
  viewMode: ViewMode;
  setViewMode: (mode: ViewMode) => void;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [isLoadingAuth, setIsLoadingAuth] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('guru');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setIsLoadingAuth(true);
      setAuthError(null);

      if (!user) {
        setFirebaseUser(null);
        setProfile(null);
        setIsAuthReady(true);
        setIsLoadingAuth(false);
        return;
      }

      if (!user.emailVerified) {
        setAuthError('Akun Google Anda belum terverifikasi. Gunakan akun Google yang emailnya terverifikasi.');
        setFirebaseUser(null);
        setProfile(null);
        setIsAuthReady(true);
        setIsLoadingAuth(false);
        return;
      }

      try {
        setFirebaseUser(user);
        const emailLower = (user.email || '').toLowerCase();
        const isBootstrapped = emailLower === BOOTSTRAPPED_ADMIN_EMAIL;

        // Check if admin marker exists
        let hasAdminDoc = false;
        try {
          const adminSnap = await getDoc(doc(db, 'admins', user.uid));
          hasAdminDoc = adminSnap.exists();
        } catch {
          hasAdminDoc = false;
        }

        // Bootstrap admin record if bootstrapped email OR brand-new uninitialized database
        let shouldBootstrapAdmin = isBootstrapped;
        if (!shouldBootstrapAdmin && !hasAdminDoc) {
          try {
            const settingsSnap = await getDoc(doc(db, 'schoolSettings', 'default'));
            if (!settingsSnap.exists()) {
              shouldBootstrapAdmin = true;
            }
          } catch {
            shouldBootstrapAdmin = false;
          }
        }

        if (shouldBootstrapAdmin && !hasAdminDoc) {
          try {
            await setDoc(doc(db, 'admins', user.uid), {
              uid: user.uid,
              email: emailLower,
              createdAt: serverTimestamp(),
            });
            hasAdminDoc = true;
          } catch (err) {
            if (isBootstrapped) {
              handleFirestoreError(err, OperationType.CREATE, `admins/${user.uid}`);
            }
          }
        }

        // Check pre-registered teacher binding by email
        let boundTeacherId = '';
        let boundRole: UserRole = isBootstrapped || hasAdminDoc ? 'admin' : 'guru';
        try {
          const bindSnap = await getDocs(
            query(collection(db, 'teacherBindings'), where('email', '==', emailLower))
          );
          if (!bindSnap.empty) {
            const binding = bindSnap.docs[0].data();
            boundTeacherId = typeof binding.teacherId === 'string' ? binding.teacherId : '';
            if (binding.role === 'admin' && (isBootstrapped || hasAdminDoc)) {
              boundRole = 'admin';
            }
          }
        } catch {
          // No binding or ignored
        }

        const userRef = doc(db, 'users', user.uid);
        const userSnap = await getDoc(userRef);

        let activeProfile: UserProfile;

        if (!userSnap.exists()) {
          const defaultTeacherId = boundTeacherId || sanitizeId(`tch_${user.uid.slice(0, 12)}`);
          const cleanName =
            normalizeTeacherName(user.displayName || '', emailLower) ||
            emailLower.split('@')[0] ||
            'Guru SMP';
          const newProfile: UserProfile = {
            uid: user.uid,
            email: clampStr(emailLower, MAX_LENGTHS.EMAIL),
            displayName: clampStr(cleanName, MAX_LENGTHS.DISPLAY_NAME),
            role: boundRole,
            teacherId: defaultTeacherId,
            schoolId: SCHOOL_ID,
          };

          await setDoc(userRef, {
            ...newProfile,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          activeProfile = newProfile;
        } else {
          const existing = userSnap.data() as UserProfile;
          const resolvedRole: UserRole =
            isBootstrapped || hasAdminDoc ? 'admin' : existing.role || 'guru';
          let resolvedTeacherId =
            existing.teacherId || boundTeacherId || sanitizeId(`tch_${user.uid.slice(0, 12)}`);
          if (boundTeacherId && resolvedTeacherId !== boundTeacherId) {
            try {
              const currentTeacherSnap = await getDoc(doc(db, 'teachers', resolvedTeacherId));
              if (!currentTeacherSnap.exists() || !currentTeacherSnap.data().nip) {
                resolvedTeacherId = boundTeacherId;
              }
            } catch {
              // Keep resolvedTeacherId if check fails
            }
          }
          const cleanDisplayName = clampStr(
            normalizeTeacherName(existing.displayName || user.displayName || '', emailLower) ||
              existing.displayName,
            MAX_LENGTHS.DISPLAY_NAME
          );
          const displayNameChanged =
            Boolean(cleanDisplayName) && cleanDisplayName !== existing.displayName;

          if (
            (resolvedRole !== existing.role && (isBootstrapped || hasAdminDoc)) ||
            resolvedTeacherId !== existing.teacherId ||
            displayNameChanged
          ) {
            const updatePayload: Record<string, unknown> = {
              teacherId: resolvedTeacherId,
              displayName: cleanDisplayName,
              updatedAt: serverTimestamp(),
            };
            if (isBootstrapped || hasAdminDoc) {
              updatePayload.role = resolvedRole;
            }
            await updateDoc(userRef, updatePayload);
          }

          activeProfile = {
            ...existing,
            displayName: cleanDisplayName,
            role: resolvedRole,
            teacherId: resolvedTeacherId,
          };
        }

        // Ensure linked teacher directory doc has uid if it exists and uid is blank
        if (activeProfile.teacherId) {
          try {
            const teacherRef = doc(db, 'teachers', activeProfile.teacherId);
            const teacherSnap = await getDoc(teacherRef);
            if (teacherSnap.exists() && !teacherSnap.data().uid) {
              await updateDoc(teacherRef, {
                uid: user.uid,
                updatedAt: serverTimestamp(),
              });
            }
          } catch {
            // Non-blocking if teacher directory entry hasn't been created yet
          }
        }

        setProfile(activeProfile);
        setViewMode(activeProfile.role === 'admin' ? 'admin' : 'guru');
      } catch (err) {
        console.error('Auth initialization error:', err);
        setAuthError(
          err instanceof Error ? err.message : 'Gagal memuat profil pengguna.'
        );
      } finally {
        setIsAuthReady(true);
        setIsLoadingAuth(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const signInWithGoogle = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Gagal masuk dengan akun Google.';
      setAuthError(message);
    }
  };

  const signOut = async () => {
    await firebaseSignOut(auth);
    setProfile(null);
    setFirebaseUser(null);
  };

  const isAdmin = profile?.role === 'admin';

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        profile,
        isAuthReady,
        isLoadingAuth,
        authError,
        isAdmin,
        viewMode,
        setViewMode: (mode) => {
          if (isAdmin) setViewMode(mode);
        },
        signInWithGoogle,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
