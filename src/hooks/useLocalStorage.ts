import { useState, useEffect, useCallback } from 'react';

export function useLocalStorage<T>(key: string, initialValue: T): [T, (val: T | ((prev: T) => T)) => void] {
  const [stored, setStored] = useState<T>(() => {
    try {
      const item = window.localStorage.getItem(key);
      return item !== null ? (JSON.parse(item) as T) : initialValue;
    } catch {
      return initialValue;
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(stored));
    } catch {
      // Ignore storage quota errors
    }
  }, [key, stored]);

  const setValue = useCallback((val: T | ((prev: T) => T)) => {
    setStored((prev) => (typeof val === 'function' ? (val as (p: T) => T)(prev) : val));
  }, []);

  return [stored, setValue];
}
