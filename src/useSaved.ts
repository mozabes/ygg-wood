import { useEffect, useState } from 'react';

/** Numbers that differ from their starting values, kept in this browser. */
export function useSaved(key: string) {
  const [saved, setSaved] = useState<Record<string, number>>(() => {
    try {
      return JSON.parse(localStorage.getItem(key) ?? '{}');
    } catch {
      return {};
    }
  });
  useEffect(() => localStorage.setItem(key, JSON.stringify(saved)), [key, saved]);
  return [saved, setSaved] as const;
}
