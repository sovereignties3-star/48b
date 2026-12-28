import React, { createContext, useContext, useEffect, useState } from 'react';
import { User, onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import {
  auth,
  googleAuthProvider,
  db,
  doc,
  getDoc,
  setDoc,
  serverTimestamp,
  handleFirestoreError,
  OperationType
} from '../lib/firebase';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  signIn: () => Promise<void>;
  logout: () => Promise<void>;
}

const GLOBAL_AUTH_CTX_KEY = '__kronosAuthContext';
const AuthContext: React.Context<AuthContextType | undefined> =
  (globalThis as Record<string, unknown>)[GLOBAL_AUTH_CTX_KEY] as React.Context<AuthContextType | undefined>
  || (((globalThis as Record<string, unknown>)[GLOBAL_AUTH_CTX_KEY] = createContext<AuthContextType | undefined>(undefined)) as React.Context<AuthContextType | undefined>);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        const userPath = `users/${currentUser.uid}`;
        const userRef = doc(db, 'users', currentUser.uid);
        try {
          let userSnap;
          try {
            userSnap = await getDoc(userRef);
          } catch (getErr) {
            if (getErr instanceof Error && getErr.message.includes('the client is offline')) {
              console.warn('Firestore user profile read skipped while offline');
              setUser(currentUser);
              setLoading(false);
              return;
            }
            handleFirestoreError(getErr, OperationType.GET, userPath);
            return;
          }

          const optionalProfile: Record<string, string> = {};
          if (currentUser.displayName && currentUser.displayName.trim()) {
            optionalProfile.displayName = currentUser.displayName.trim().slice(0, 160);
          }
          if (currentUser.photoURL && currentUser.photoURL.trim()) {
            optionalProfile.photoURL = currentUser.photoURL.trim().slice(0, 1024);
          }

          if (!userSnap.exists()) {
            try {
              await setDoc(userRef, {
                uid: currentUser.uid,
                email: (currentUser.email || '').slice(0, 320),
                ...optionalProfile,
                role: 'user',
                createdAt: serverTimestamp(),
                lastLogin: serverTimestamp()
              });
            } catch (createErr) {
              handleFirestoreError(createErr, OperationType.CREATE, userPath);
            }
          } else {
            try {
              await setDoc(
                userRef,
                {
                  ...optionalProfile,
                  lastLogin: serverTimestamp()
                },
                { merge: true }
              );
            } catch (updateErr) {
              handleFirestoreError(updateErr, OperationType.UPDATE, userPath);
            }
          }
        } catch (err) {
          console.error('Firestore user sync failed:', err);
        }
      }
      setUser(currentUser);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const signIn = async () => {
    try {
      await signInWithPopup(auth, googleAuthProvider);
    } catch (error) {
      console.error('Sign in failed', error);
    }
  };

  const logout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error('Sign out failed', error);
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, signIn, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
