import { LocaleProvider, SplashScreen, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import type { PropsWithChildren } from 'react';
import { StyleSheet } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AppProvider } from '@/components/AppProvider';
import { DirectionView } from '@/components/DirectionView';
import { LockGate } from '@/components/LockGate';
import { ToastProvider } from '@/components/Toast';
import { useAppFonts } from '@/hooks/useAppFonts';
import { useLanguage } from '@/hooks/useLanguage';
import { colors } from '@/theme';

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const fontsReady = useAppFonts();
  if (!fontsReady) return null;
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <AppProvider>
        <Localized>
          <Stack
            screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.cream } }}
          />
        </Localized>
      </AppProvider>
    </SafeAreaProvider>
  );
}

/** Page animations and back gestures follow the reading direction too. */
function Localized({ children }: PropsWithChildren) {
  const { direction } = useLanguage();
  return (
    <LocaleProvider direction={direction}>
      <DirectionView style={styles.fill}>
        <ToastProvider>
          <LockGate>{children}</LockGate>
        </ToastProvider>
      </DirectionView>
    </LocaleProvider>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
