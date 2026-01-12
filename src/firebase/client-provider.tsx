'use client';
import React, { createContext, useContext, useEffect, useState } from 'react';
import { FirebaseApp } from 'firebase/app';
import { Auth } from 'firebase/auth';
import { Firestore } from 'firebase/firestore';
import { initializeFirebase } from '.';
import { FirebaseProvider as CoreFirebaseProvider } from './provider';

interface FirebaseContextType {
  app: FirebaseApp | null;
  auth: Auth | null;
  firestore: Firestore | null;
}

const FirebaseContext = createContext<FirebaseContextType>({
  app: null,
  auth: null,
  firestore: null,
});

export const FirebaseProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [firebase, setFirebase] = useState<FirebaseContextType>({
    app: null,
    auth: null,
    firestore: null,
  });

  useEffect(() => {
    const { app, auth, firestore } = initializeFirebase();
    setFirebase({ app, auth, firestore });
  }, []);

  if (!firebase.app) {
    // You can render a loading spinner here
    return <div>Loading Firebase...</div>;
  }

  return (
    <CoreFirebaseProvider
      app={firebase.app}
      auth={firebase.auth!}
      firestore={firebase.firestore!}
    >
      {children}
    </CoreFirebaseProvider>
  );
};

    