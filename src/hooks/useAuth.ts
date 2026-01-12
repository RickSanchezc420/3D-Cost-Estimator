"use client";

import * as React from "react";
import { getAuth, onAuthStateChanged, type User } from "firebase/auth";
import { getFirestore, doc, onSnapshot, type DocumentData } from "firebase/firestore";
import { getApps, initializeApp, type FirebaseApp } from "firebase/app";
import { firebaseConfig } from "@/firebase/config";
import { UserProfile } from "@/lib/types";

let app: FirebaseApp;
if (!getApps().length) {
  app = initializeApp(firebaseConfig);
} else {
  app = getApps()[0];
}

const auth = getAuth(app);
const firestore = getFirestore(app);

export function useAuth() {
  const [user, setUser] = React.useState<User | null>(null);
  const [userProfile, setUserProfile] = React.useState<UserProfile | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUser(user);
      if (!user) {
        setUserProfile(null);
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  React.useEffect(() => {
    if (user && !userProfile) {
      const userDocRef = doc(firestore, `users/${user.uid}`);
      const unsubscribe = onSnapshot(userDocRef, (docSnap) => {
        if (docSnap.exists()) {
          setUserProfile({ id: docSnap.id, ...docSnap.data() } as UserProfile);
        } else {
            // This might happen briefly on new user creation
            setUserProfile(null);
        }
        setLoading(false);
      }, (error) => {
          console.error("Error fetching user profile:", error);
          setUserProfile(null);
          setLoading(false);
      });

      return () => unsubscribe();
    } else if (!user) {
        setLoading(false);
    }
  }, [user, userProfile]);

  return { user, userProfile, loading, app, auth, firestore };
}
