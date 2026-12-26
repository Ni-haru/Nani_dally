import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

export type LoadState<Data> =
  | { status: 'loading' }
  | { status: 'failed'; reload: () => void }
  | { status: 'ready'; data: Data; reload: () => void };

/**
 * Reads data when a page opens, and again each time she comes back to it.
 * Wrap `load` in `useCallback`: a new function means new data is needed.
 */
export function useLoad<Data>(load: () => Promise<Data>): LoadState<Data> {
  const [result, setResult] = useState<
    { status: 'loading' } | { status: 'failed' } | { status: 'ready'; data: Data }
  >({ status: 'loading' });
  const latest = useRef(0);

  const run = useCallback(async () => {
    latest.current += 1;
    const current = latest.current;
    try {
      const data = await load();
      // A slow answer to an old search must not replace a newer one.
      if (current === latest.current) setResult({ status: 'ready', data });
    } catch (error) {
      console.error('Could not load', error);
      if (current === latest.current) setResult({ status: 'failed' });
    }
  }, [load]);

  useFocusEffect(
    useCallback(() => {
      void run();
    }, [run]),
  );

  const reload = () => void run();
  return result.status === 'loading' ? result : { ...result, reload };
}
