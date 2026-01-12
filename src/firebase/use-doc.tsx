
"use client";

import {
  onSnapshot,
  type DocumentReference,
} from "firebase/firestore";
import { useEffect, useState } from "react";

export function useDoc<T>(reference: DocumentReference<T> | null) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (!reference) {
      setData(null);
      setLoading(false);
      return;
    }

    const unsubscribe = onSnapshot(
      reference,
      (snapshot) => {
        if (snapshot.exists()) {
          setData(snapshot.data() as T);
        } else {
          setData(null);
        }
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
