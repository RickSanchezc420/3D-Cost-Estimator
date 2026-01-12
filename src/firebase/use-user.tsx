'use client';

import * as React from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { useAuth, useFirestore } from './provider';
import { useDoc } from './use-doc';

// A basic user profile structure
export interface UserProfile {
  id: string;
  email: string;
  role: 'admin' | 'crew';
  [key: string]: any;
}

interface UseUserReturn {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
}

export function useUser(): UseUserReturn {
  const auth = useAuth();
  const [user, setUser] = React.useState<User | null>(null);
  const [loadingUser, setLoadingUser] = React.useState(true);

  React.useEffect(() => {
    if (!auth) return;
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUser(user);
      setLoadingUser(false);
    });
    return () => unsubscribe();
  }, [auth]);

  const docPath = user ? `/users/${user.uid}` : '';
  const { data: profile, loading: loadingProfile } = useDoc<UserProfile>(docPath);

  return { user, profile, loading: loadingUser || loadingProfile };
}
