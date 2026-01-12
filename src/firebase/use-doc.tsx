'use client';

import * as React from 'react';
import { doc, onSnapshot, type DocumentData } from 'firebase/firestore';
import { useFirestore } from './provider';

export function useDoc<T extends DocumentData>(docPath: string) {
  const firestore = useFirestore();
  const [data, setData] = React.useState<T | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<Error | null>(null);

  React.useEffect(() => {
    if (!firestore || !docPath) {
        setLoading(false);
        return;
    };

    const docRef = doc(firestore, docPath);

    const unsubscribe = onSnapshot(
      docRef,
      (snapshot) => {
        if (snapshot.exists()) {
          setData({ id: snapshot.id, ...snapshot.data() } as T);
        } else {
          setData(null); // Document does not exist
        }
        setLoading(false);
      },
      (err) => {
        console.error('Error fetching document: ', err);
        setError(err);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [docPath, firestore]);

  return { data, loading, error };
}
