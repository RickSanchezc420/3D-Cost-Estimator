"use client";

import * as React from "react";
import { getAuth, onAuthStateChanged, type User, type Auth } from "firebase/auth";
import { getFirestore, doc, onSnapshot, type Firestore } from "firebase/firestore";
import { getApps, initializeApp, type FirebaseApp } from "firebase/app";
import { UserProfile } from "@/lib/types";

// This is the config object that will be used to initialize Firebase.
// It reads directly from the client-side environment variables.
const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

type FirebaseInstances = {
  app: FirebaseApp;
  auth: Auth;
  firestore: Firestore;
};

// We will store the initialized instances here to prevent re-initialization.
let firebaseInstances: FirebaseInstances | null = null;

const getFirebaseInstances = (): FirebaseInstances => {
  if (firebaseInstances) {
    return firebaseInstances;
  }

  // Check if all required config keys are present.
  if (!firebaseConfig.apiKey || !firebaseConfig.projectId) {
    throw new Error("Firebase config is not valid. Please check your .env file.");
  }
  
  const app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
  const auth = getAuth(app);
  const firestore = getFirestore(app);

  firebaseInstances = { app, auth, firestore };
  return firebaseInstances;
};


export function useAuth() {
  const [user, setUser] = React.useState<User | null>(null);
  const [userProfile, setUserProfile] = React.useState<UserProfile | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [instances, setInstances] = React.useState<{ auth: Auth, firestore: Firestore } | null>(null);

  React.useEffect(() => {
    // This effect runs only on the client, after the component mounts.
    // This guarantees that process.env.NEXT_PUBLIC_* variables are available.
    try {
      const { auth, firestore } = getFirebaseInstances();
      setInstances({ auth, firestore });

      const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
        setUser(user);
        if (!user) {
          // If there is no user, clear the profile and stop loading.
          setUserProfile(null);
          setLoading(false);
        }
      });
      
      // Cleanup auth subscription on unmount
      return () => unsubscribeAuth();
    } catch (error) {
      console.error("Firebase initialization failed:", error);
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    // This effect runs when the user object changes.
    if (user && instances) {
      // If there is a user, listen for their profile document in Firestore.
      const userDocRef = doc(instances.firestore, `users/${user.uid}`);
      const unsubscribeProfile = onSnapshot(userDocRef, (docSnap) => {
        if (docSnap.exists()) {
          setUserProfile({ id: docSnap.id, ...docSnap.data() } as UserProfile);
        } else {
          setUserProfile(null);
        }
        setLoading(false);
      }, (error) => {
          console.error("Error fetching user profile:", error);
          setUserProfile(null);
          setLoading(false);
      });

      // Cleanup profile subscription on unmount or user change.
      return () => unsubscribeProfile();
    }
  }, [user, instances]);

  return { 
    user, 
    userProfile, 
    loading, 
    auth: instances?.auth || null, 
    firestore: instances?.firestore || null
  };
}
