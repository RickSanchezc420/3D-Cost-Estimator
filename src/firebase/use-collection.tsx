
"use client";

import {
  collection,
  onSnapshot,
  query,
  where,
  type CollectionReference,
  type Query,
} from "firebase/firestore";
import { useEffect, useState } from "react";

export function useCollection<T>(reference: CollectionReference<T> | Query<T> | null) {
  const [data, setData] = useState<T[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (!reference) {
      setData([]);
      setLoading(false);
      return;
    }

    const unsubscribe = onSnapshot(
      reference,
      (snapshot) => {
        const result: T[] = [];
        snapshot.forEach((doc) => {
          result.push({ ...doc.data(), id: doc.id });
        });
        setData(result);
        setLoading(false);
      },
      (err) => {
        console.error(err);
        setError(err);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [reference]);

  return { data, loading, error };
}
