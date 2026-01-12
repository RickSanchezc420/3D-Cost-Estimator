
"use client";

import * as React from "react";
import { useUser, useDoc } from "@/firebase";
import { doc, type DocumentReference } from "firebase/firestore";
import { useFirestore } from "@/firebase";
import type { UserProfile } from "@/lib/types";

export const useAuth = () => {
  const { user, loading: userLoading, error: userError } = useUser();
  const firestore = useFirestore();

  const userProfileRef = React.useMemo(() => {
    if (!user || !firestore) return null;
    return doc(firestore, "users", user.uid) as DocumentReference<UserProfile>;
  }, [user, firestore]);

  const {
    data: userProfile,
    loading: profileLoading,
    error: profileError,
  } = useDoc<UserProfile>(userProfileRef);

  const isAdmin = userProfile?.role === "admin" || user?.email === 'simon@cheops.lu';

  return {
    user,
    userProfile,
    isAdmin,
    loading: userLoading || profileLoading,
    error: userError || profileError,
  };
};

    