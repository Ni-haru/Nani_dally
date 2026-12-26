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
import type { LockService } from '@/services/lockService';
import type { AppSettings, Profile } from '@/services/settingsService';
import { colors } from '@/theme';
import type { RyalSettings } from '@/utils/money';

import { Button } from './Button';
import { DirectionView } from './DirectionView';
import { EmptyState } from './EmptyState';

interface AppContextValue {
  services: Services;
  lock: LockService;
  profile: Profile;
  ryal: RyalSettings;
  saveProfile: (profile: Profile) => Promise<void>;
  saveRyal: (ryal: RyalSettings) => Promise<void>;
  setLanguage: (language: Language) => Promise<void>;
  /** Reads the settings again, after a backup replaced them. */
  reloadSettings: () => Promise<void>;
}

type StartState =
  | { status: 'starting' }
  | { status: 'failed'; retryLabel: string; title: string; text: string }
  | { status: 'ready'; services: Services; lock: LockService };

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
  const [settings, setSettings] = useState<Pick<AppSettings, 'profile' | 'ryal'> | null>(null);
  const [attempt, setAttempt] = useState(0);

  const loadSettings = useCallback(async (services: Services) => {
    const saved = await services.settings.load();
    const language = saved.language ?? languageFromDevice(getLocales()[0]);
    await initI18n(language);
    applyToDocument(language);
    setSettings({ profile: saved.profile, ryal: saved.ryal });
  }, []);

  useEffect(() => {
    let cancelled = false;
    const start = async () => {
      try {
        const { services, lock } = await startServices();
        await loadSettings(services);
        if (cancelled) return;
        setState({ status: 'ready', services, lock });
        services.backup.removeUnusedPhotos().catch((error: unknown) => {
          console.warn('Could not clean up unused photos', error);
        });
      } catch (error) {
        console.error('Could not start the app', error);
        const i18n = await initI18n(languageFromDevice(getLocales()[0]));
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
  }, [attempt, loadSettings]);

  useEffect(() => {
    if (state.status !== 'starting') void SplashScreen.hideAsync();
  }, [state.status]);

  const value = useMemo<AppContextValue | null>(() => {
    if (state.status !== 'ready' || !settings) return null;
    const { services, lock } = state;
    return {
      services,
      lock,
      ...settings,
      // Each one is saved first: if that fails, the screen does not pretend it worked.
      async saveProfile(profile) {
        await services.settings.saveProfile(profile);
        setSettings((current) => current && { ...current, profile });
      },
      async saveRyal(ryal) {
        await services.settings.saveRyal(ryal);
        setSettings((current) => current && { ...current, ryal });
      },
      async setLanguage(language) {
        await services.settings.saveLanguage(language);
        await initI18n(language);
        applyToDocument(language);
      },
      reloadSettings: () => loadSettings(services),
    };
  }, [state, settings, loadSettings]);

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
