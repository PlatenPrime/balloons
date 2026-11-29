import { useEffect, useState } from 'react';

/** Keep draft filters in sync when URL search (applied) changes via back/forward/deep-link. */
export function useSyncedDraft<T>(applied: T): [T, (next: T | ((prev: T) => T)) => void] {
  const [draft, setDraft] = useState(applied);
  useEffect(() => {
    setDraft(applied);
  }, [applied]);
  return [draft, setDraft];
}
