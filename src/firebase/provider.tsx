'use client';
import {
  createContext,
  useContext,
  type ReactNode,
  useState,
  useEffect,
} from 'react';
import type { FirebaseApp } from 'firebase/app';
import type { Auth, User } from 'firebase/auth';
import type { Firestore } from 'firebase/firestore';
import { auth as firebaseAuth } from './index';
import { useRouter, usePathname } from 'next/navigation';

interface FirebaseContextType {
  app: FirebaseApp | null;
  firestore: Firestore | null;
  auth: Auth | null;
  user: User | null;
}

const FirebaseContext = createContext<FirebaseContextType | undefined>(
  undefined
);

export const FirebaseProvider = ({
  children,
  app,
  firestore,
  auth,
}: {
  children: ReactNode;
  app: FirebaseApp;
  firestore: Firestore;
  auth: Auth;
}) => {
  const [user, setUser] = useState<User | null>(null);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const unsubscribe = firebaseAuth.onAuthStateChanged((user) => {
      setUser(user);
      
      const isPublicPath = pathname.startsWith('/login') || pathname.startsWith('/tournaments/');
      
      if (!user && !isPublicPath) {
        router.push('/login');
      }
    });

    return () => unsubscribe();
  }, [router, pathname]);

  return (
    <FirebaseContext.Provider value={{ app, firestore, auth, user }}>
      {children}
    </FirebaseContext.Provider>
  );
};

export const FirebaseClientProvider = ({
  children,
}: {
  children: ReactNode;
}) => {
  const { firebaseApp, firestore, auth } = require('./index');
  return (
    <FirebaseProvider app={firebaseApp} firestore={firestore} auth={auth}>
      {children}
    </FirebaseProvider>
  );
};

export const useFirebaseApp = () => {
  const context = useContext(FirebaseContext);
  if (context === undefined) {
    throw new Error(
      'useFirebaseApp must be used within a FirebaseProvider'
    );
  }
  return context.app;
};

export const useFirestore = () => {
  const context = useContext(FirebaseContext);
  if (context === undefined) {
    throw new Error(
      'useFirestore must be used within a FirebaseProvider'
    );
  }
  return context.firestore;
};

export const useAuth = () => {
  const context = useContext(FirebaseContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within a FirebaseProvider');
  }
  return context.auth;
};

export const useUser = () => {
  const context = useContext(FirebaseContext);
  if (context === undefined) {
    throw new Error('useUser must be used within a FirebaseProvider');
  }
  return context.user;
};
