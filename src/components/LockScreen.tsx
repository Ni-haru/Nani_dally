import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BackHandler, ScrollView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { askBiometrics, askPhoneLock, canUseBiometrics, phoneHasLock } from '@/storage/biometrics';
import { colors, spacing } from '@/theme';

import { useApp } from './AppProvider';
import { AppText } from './AppText';
import { Button } from './Button';
import { Icon } from './Icon';
import { PinPad } from './PinPad';
import { useToast } from './Toast';

export function LockScreen({ onUnlock }: { onUnlock: () => void }) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { lock } = useApp();
  const showToast = useToast();
  const [checking, setChecking] = useState(false);
  const [wrong, setWrong] = useState(false);
  const [waitSeconds, setWaitSeconds] = useState(0);
  const [biometrics, setBiometrics] = useState(false);
  const [forgot, setForgot] = useState(false);
  const [canReset, setCanReset] = useState(false);

  const scanFingerprint = useCallback(async () => {
    try {
      if (await askBiometrics(t('lock.biometricPrompt'), t('lock.usePin'))) onUnlock();
    } catch (error) {
      // The PIN always works, so this only needs a note.
      console.warn('Biometrics failed', error);
    }
  }, [onUnlock, t]);

  useEffect(() => {
    let left = false;
    const prepare = async () => {
      const allowed = (await lock.status()).biometrics && (await canUseBiometrics());
      if (left) return;
      setBiometrics(allowed);
      if (allowed) await scanFingerprint();
    };
    prepare().catch((error: unknown) => console.warn('Biometrics unavailable', error));
    phoneHasLock().then(setCanReset, () => setCanReset(false));
    return () => {
      left = true;
    };
  }, [lock, scanFingerprint]);

  useEffect(() => {
    if (waitSeconds <= 0) return;
    const timer = setTimeout(() => setWaitSeconds(waitSeconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [waitSeconds]);

  // The back button must not move the hidden pages.
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      BackHandler.exitApp();
      return true;
    });
    return () => subscription.remove();
  }, []);

  const check = async (pin: string) => {
    setChecking(true);
    try {
      const result = await lock.unlock(pin);
      if (result.ok) {
        onUnlock();
        return;
      }
      setWrong(true);
      setWaitSeconds(Math.ceil(result.waitMs / 1000));
    } catch (error) {
      console.error('Could not check the PIN', error);
      showToast(t('errors.actionFailed'), 'error');
    } finally {
      setChecking(false);
    }
  };

  const reset = async () => {
    try {
      if (!(await askPhoneLock(t('lock.resetPrompt')))) return;
      await lock.disable();
      showToast(t('lock.removed'));
      onUnlock();
    } catch (error) {
      console.error('Could not reset the PIN', error);
      showToast(t('errors.actionFailed'), 'error');
    }
  };

  let message = t('lock.enter');
  if (waitSeconds > 0) message = t('lock.wait', { seconds: waitSeconds });
  else if (wrong) message = t('lock.wrong');

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + spacing.xl, paddingBottom: insets.bottom + spacing.xl },
      ]}
    >
      <Icon name="lock-keyhole" size={40} />
      <AppText
        variant="heading"
        align="center"
        color={wrong ? 'burgundy' : 'brown'}
        accessibilityLiveRegion="polite"
      >
        {message}
      </AppText>
      <PinPad disabled={checking || waitSeconds > 0} onComplete={(pin) => void check(pin)} />
      {biometrics ? (
        <Button
          icon="fingerprint"
          variant="secondary"
          label={t('lock.useBiometrics')}
          onPress={() => void scanFingerprint()}
        />
      ) : null}
      {forgot ? (
        <>
          <AppText align="center">
            {canReset ? t('lock.forgotWithPhone') : t('lock.forgotNoPhone')}
          </AppText>
          {canReset ? <Button label={t('lock.reset')} onPress={() => void reset()} /> : null}
        </>
      ) : (
        <Button variant="secondary" label={t('lock.forgot')} onPress={() => setForgot(true)} />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { ...StyleSheet.absoluteFill, backgroundColor: colors.cream },
  content: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xl,
    paddingHorizontal: spacing.xl,
  },
});
