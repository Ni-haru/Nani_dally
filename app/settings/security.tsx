import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useApp } from '@/components/AppProvider';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Loaded } from '@/components/Loaded';
import { PinPad } from '@/components/PinPad';
import { Screen } from '@/components/Screen';
import { Section } from '@/components/Section';
import { SwitchRow } from '@/components/SwitchRow';
import { useAction } from '@/hooks/useAction';
import { useLoad } from '@/hooks/useLoad';
import { askBiometrics, canUseBiometrics } from '@/storage/biometrics';

/** What the PIN pad is asking for. */
type Step =
  | { name: 'current'; then: 'change' | 'turnOff' }
  | { name: 'new' }
  | { name: 'repeat'; pin: string };

export default function SecurityScreen() {
  const { t } = useTranslation();
  const { lock } = useApp();
  const { run, busy } = useAction();
  const [step, setStep] = useState<Step | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const state = useLoad(
    useCallback(
      async () => ({ ...(await lock.status()), hasBiometrics: await canUseBiometrics() }),
      [lock],
    ),
  );
  const go = (next: Step | null, message: string | null = null) => {
    setStep(next);
    setProblem(message);
  };

  const enter = (pin: string, reload: () => void) =>
    run(async () => {
      if (!step) return;
      if (step.name === 'current') {
        const result = await lock.unlock(pin);
        if (!result.ok) {
          setProblem(
            result.waitMs > 0
              ? t('lock.wait', { seconds: Math.ceil(result.waitMs / 1000) })
              : t('lock.wrong'),
          );
        } else if (step.then === 'change') {
          go({ name: 'new' });
        } else {
          await lock.disable();
          go(null);
          reload();
        }
      } else if (step.name === 'new') {
        go({ name: 'repeat', pin });
      } else if (step.pin !== pin) {
        go({ name: 'new' }, t('lock.different'));
      } else {
        await lock.setPin(pin);
        go(null);
        reload();
      }
    });

  return (
    <Screen title={t('lock.title')} showBack onBack={step ? () => go(null) : undefined}>
      <Loaded state={state}>
        {(status, reload) => {
          if (step) {
            const titles = {
              current: t('lock.enterCurrent'),
              new: t('lock.enterNew'),
              repeat: t('lock.repeat'),
            };
            return (
              <>
                <AppText variant="heading" align="center">
                  {titles[step.name]}
                </AppText>
                {problem ? (
                  <AppText align="center" color="burgundy" accessibilityRole="alert">
                    {problem}
                  </AppText>
                ) : null}
                <PinPad
                  key={step.name}
                  disabled={busy}
                  onComplete={(pin) => void enter(pin, reload)}
                />
              </>
            );
          }
          if (!status.enabled) {
            return (
              <>
                <AppText>{t('lock.intro')}</AppText>
                <Button
                  icon="lock-keyhole"
                  label={t('lock.create')}
                  onPress={() => go({ name: 'new' })}
                />
                <Forgotten />
              </>
            );
          }
          return (
            <>
              <AppText>{t('lock.isOn')}</AppText>
              {status.hasBiometrics ? (
                <Card>
                  <SwitchRow
                    label={t('lock.biometrics')}
                    hint={t('lock.biometricsHint')}
                    value={status.biometrics}
                    onChange={(wanted) =>
                      void run(async () => {
                        // Try it once, so she knows it works before relying on it.
                        if (
                          wanted &&
                          !(await askBiometrics(t('lock.biometricPrompt'), t('common.cancel')))
                        ) {
                          return;
                        }
                        await lock.setBiometrics(wanted);
                        reload();
                      })
                    }
                  />
                </Card>
              ) : null}
              <Button
                label={t('lock.change')}
                onPress={() => go({ name: 'current', then: 'change' })}
              />
              <Button
                variant="secondary"
                label={t('lock.turnOff')}
                onPress={() => go({ name: 'current', then: 'turnOff' })}
              />
              <Forgotten />
            </>
          );
        }}
      </Loaded>
    </Screen>
  );
}

function Forgotten() {
  const { t } = useTranslation();
  return (
    <Section title={t('lock.forgot')}>
      <AppText>{t('lock.forgotText')}</AppText>
    </Section>
  );
}
