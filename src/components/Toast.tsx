import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type PropsWithChildren,
} from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, maxContentWidth, radius, spacing } from '@/theme';

import { AppText } from './AppText';
import { Icon } from './Icon';

type ToastKind = 'success' | 'error';
type ShowToast = (message: string, kind?: ToastKind) => void;

const ToastContext = createContext<ShowToast>(() => {});

/** Shows a short message after an action, so it is always clear that it worked. */
export const useToast = () => useContext(ToastContext);

const VISIBLE_MS = 3500;

export function ToastProvider({ children }: PropsWithChildren) {
  const insets = useSafeAreaInsets();
  const [toast, setToast] = useState<{ message: string; kind: ToastKind } | null>(null);

  const show = useCallback<ShowToast>(
    (message, kind = 'success') => setToast({ message, kind }),
    [],
  );

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [toast]);

  return (
    <ToastContext.Provider value={show}>
      {children}
      <View
        pointerEvents="none"
        accessibilityLiveRegion="polite"
        style={[styles.area, { top: insets.top + spacing.sm }]}
      >
        {toast ? (
          <View style={styles.toast} accessibilityRole="alert">
            <Icon name={toast.kind === 'success' ? 'circle-check' : 'circle-alert'} color="white" />
            <AppText variant="label" color="white" style={styles.text}>
              {toast.message}
            </AppText>
          </View>
        ) : null}
      </View>
    </ToastContext.Provider>
  );
}

const styles = StyleSheet.create({
  area: { position: 'absolute', start: 0, end: 0, paddingHorizontal: spacing.lg },
  toast: {
    width: '100%',
    maxWidth: maxContentWidth,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.md,
    backgroundColor: colors.brown,
  },
  text: { flex: 1 },
});
