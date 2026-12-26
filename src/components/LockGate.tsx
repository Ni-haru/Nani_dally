import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type PropsWithChildren,
} from 'react';
import { AppState, StyleSheet, View } from 'react-native';

import { useApp } from './AppProvider';
import { LockScreen } from './LockScreen';

/** A short pause, such as taking a photo or reading a message, does not lock the app. */
const LOCK_AFTER_MS = 60_000;

const LockedContext = createContext(false);

/** Panels sit above every page, so they must close themselves while locked. */
export const useLocked = () => useContext(LockedContext);

type Gate = 'checking' | 'open' | 'locked';

/** Asks for the PIN when the app opens, and after it has been away for a while. */
export function LockGate({ children }: PropsWithChildren) {
  const { lock } = useApp();
  const [gate, setGate] = useState<Gate>('checking');
  /** Nothing private is drawn before the first unlock. */
  const [opened, setOpened] = useState(false);
  const leftAt = useRef<number | null>(null);

  const open = useCallback(() => {
    setOpened(true);
    setGate('open');
  }, []);

  useEffect(() => {
    lock
      .status()
      .then(({ enabled }) => (enabled ? setGate('locked') : open()))
      .catch((error: unknown) => {
        // Not being able to tell is not a reason to let someone in.
        console.error('Could not read the lock', error);
        setGate('locked');
      });
  }, [lock, open]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'background') {
        leftAt.current ??= Date.now();
        return;
      }
      if (state !== 'active' || leftAt.current === null) return;
      const away = Date.now() - leftAt.current;
      leftAt.current = null;
      if (away < LOCK_AFTER_MS) return;
      lock
        .status()
        .then(({ enabled }) => {
          if (enabled) setGate('locked');
        })
        .catch(() => setGate('locked'));
    });
    return () => subscription.remove();
  }, [lock]);

  const locked = gate !== 'open';
  return (
    <LockedContext.Provider value={locked}>
      {/* Kept alive behind the lock, so a half-filled form is still there afterwards. */}
      {opened ? <View style={[styles.fill, locked && styles.hidden]}>{children}</View> : null}
      {gate === 'locked' ? <LockScreen onUnlock={open} /> : null}
    </LockedContext.Provider>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  hidden: { display: 'none' },
});
