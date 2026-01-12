'use client';

import * as React from 'react';
import {
  onSnapshot,
  query,
  collection,
  where,
  orderBy,
  limit,
  startAt,
  startAfter,
  endAt,
  endBefore,
  doc,
  type Firestore,
  type Query,
  type DocumentData,
  type CollectionReference,
} from 'firebase/firestore';
import { useFirestore } from './provider';

interface UseCollectionOptions {
  where?: [string, '==', any];
  orderBy?: [string, 'asc' | 'desc'];
  limit?: number;
  startAt?: any;
  startAfter?: any;
  endAt?: any;
  endBefore?: any;
}

export function useCollection<T extends DocumentData>(
  collectionPath: string,
  options?: UseCollectionOptions
) {
  const firestore = useFirestore();
  const [data, setData] = React.useState<T[] | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<Error | null>(null);

  React.useEffect(() => {
    if (!firestore) return;

    let q: Query = collection(firestore, collectionPath);

    if (options?.where) {
      q = query(q, where(...options.where));
    }
    if (options?.orderBy) {
      q = query(q, orderBy(...options.orderBy));
    }
    if (options?.limit) {
      q = query(q, limit(options.limit));
    }
    if (options?.startAt) {
      q = query(q, startAt(options.startAt));
    }
    if (options?.startAfter) {
      q = query(q, startAfter(options.startAfter));
    }
    if (options?.endAt) {
      q = query(q, endAt(options.endAt));
    }
    if (options?.endBefore) {
      q = query(q, endBefore(options.endBefore));
    }

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const docs = snapshot.docs.map(
          (doc) => ({ id: doc.id, ...doc.data() } as T)
        );
        setData(docs);
        setLoading(false);
      },
      (err) => {
        console.error('Error fetching collection: ', err);
        setError(err);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [collectionPath, firestore, options]);

  return { data, loading, error };
}
