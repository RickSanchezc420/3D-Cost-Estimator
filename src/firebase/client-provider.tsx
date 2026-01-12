"use client";

import React, { useEffect, useState, useMemo } from 'react';
import { FirebaseApp, getApps, initializeApp } from 'firebase/app';
import { Auth, getAuth } from 'firebase/auth';
import { Firestore, getFirestore } from 'firebase/firestore';
import { FirebaseProvider as CoreFirebaseProvider } from './provider';

interface FirebaseInstances {
  app: FirebaseApp;
  auth: Auth;
  firestore: Firestore;
}

export const FirebaseClientProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [instances, setInstances] = useState<FirebaseInstances | null>(null);

  useEffect(() => {
    // This code only runs on the client
    const firebaseConfig = {
      apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
      authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
      projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
      storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
      messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
      appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
    };

    if (firebaseConfig.apiKey) {
      let app: FirebaseApp;
      if (getApps().length === 0) {
        app = initializeApp(firebaseConfig);
      } else {
        app = getApps()[0];
      }
      
      const auth = getAuth(app);
      const firestore = getFirestore(app);

      setInstances({ app, auth, firestore });
    } else {
      console.error("Firebase config is missing. Check your .env.local file.");
    }
  }, []);

  const value = useMemo(() => instances, [instances]);

  if (!value) {
    return <div className="flex h-screen w-full items-center justify-center">Loading Firebase...</div>;
  }

  return (
    <CoreFirebaseProvider app={value.app} auth={value.auth} firestore={value.firestore}>
      {children}
    </CoreFirebaseProvider>
  );
};
