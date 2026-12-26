import { getLocales } from 'expo-localization';
import { SplashScreen } from 'expo-router';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from 'react';
import { Platform, StyleSheet } from 'react-native';

import { initI18n } from '@/i18n';
import { directionOf, languageFromDevice, type Language } from '@/i18n/languages';
import { startServices, type Services } from '@/services';
import { colors } from '@/theme';

import { Button } from './Button';
import { DirectionView } from './DirectionView';
import { EmptyState } from './EmptyState';

interface AppContextValue {
  services: Services;
  ownerName: string;
  setOwnerName: (name: string) => Promise<void>;
  setLanguage: (language: Language) => Promise<void>;
}

type StartState =
  | { status: 'starting' }
  | { status: 'failed'; retryLabel: string; title: string; text: string }
  | { status: 'ready'; services: Services };

const AppContext = createContext<AppContextValue | null>(null);

export function useApp(): AppContextValue {
  const value = useContext(AppContext);
  if (!value) throw new Error('useApp must be used inside AppProvider');
  return value;
}

/** Web preview only: scrollbars and the browser follow the reading direction. */
function applyToDocument(language: Language) {
  if (Platform.OS !== 'web') return;
  document.documentElement.lang = language;
  document.documentElement.dir = directionOf(language);
}

/** Opens the notebook: database first, then the saved language and name. */
export function AppProvider({ children }: PropsWithChildren) {
  const [state, setState] = useState<StartState>({ status: 'starting' });
  const [ownerName, setOwnerNameState] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const start = async () => {
      const deviceLanguage = languageFromDevice(getLocales()[0]);
      try {
        const services = await startServices();
        const saved = await services.settings.load();
        const language = saved.language ?? deviceLanguage;
        await initI18n(language);
        if (cancelled) return;
        applyToDocument(language);
        setOwnerNameState(saved.ownerName);
        setState({ status: 'ready', services });
      } catch (error) {
        console.error('Could not start the app', error);
        const i18n = await initI18n(deviceLanguage);
        if (cancelled) return;
        setState({
          status: 'failed',
          title: i18n.t('errors.loadFailed'),
          text: i18n.t('errors.startFailed'),
          retryLabel: i18n.t('common.retry'),
        });
      }
    };
    void start();
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  useEffect(() => {
    if (state.status !== 'starting') void SplashScreen.hideAsync();
  }, [state.status]);

  const services = state.status === 'ready' ? state.services : null;

  const setLanguage = useCallback(
    async (language: Language) => {
      if (!services) return;
      // Saved first: if saving fails the screen does not pretend it worked.
      await services.settings.saveLanguage(language);
      await initI18n(language);
      applyToDocument(language);
    },
    [services],
  );

  const setOwnerName = useCallback(
    async (name: string) => {
      if (!services) return;
      await services.settings.saveOwnerName(name);
      setOwnerNameState(name.trim());
    },
    [services],
  );

  const value = useMemo(
    () => (services ? { services, ownerName, setOwnerName, setLanguage } : null),
    [services, ownerName, setOwnerName, setLanguage],
  );

  if (state.status === 'failed') {
    return (
      <DirectionView style={styles.failed}>
        <EmptyState icon="circle-alert" title={state.title} text={state.text}>
          <Button label={state.retryLabel} onPress={() => setAttempt((count) => count + 1)} />
        </EmptyState>
      </DirectionView>
    );
  }
  // Still starting: the splash screen is covering the app.
  if (!value) return null;
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

const styles = StyleSheet.create({
  failed: { flex: 1, backgroundColor: colors.cream },
});
