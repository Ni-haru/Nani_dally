import { useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Keyboard, Pressable, StyleSheet, View } from 'react-native';

import { useApp } from '@/components/AppProvider';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Icon } from '@/components/Icon';
import { QuantityField } from '@/components/QuantityField';
import { Row } from '@/components/Row';
import { Screen } from '@/components/Screen';
import { Section } from '@/components/Section';
import { SwitchRow } from '@/components/SwitchRow';
import { useAction } from '@/hooks/useAction';
import { useFormat } from '@/hooks/useFormat';
import { useLanguage } from '@/hooks/useLanguage';
import { useLoad } from '@/hooks/useLoad';
import { languageNames, languages, type Language } from '@/i18n/languages';
import { colors, fontFamilies, radius, spacing, touchTarget } from '@/theme';
import { DEFAULT_RYAL_RATE, isRyalRate } from '@/utils/money';

export default function SettingsScreen() {
  const { t } = useTranslation();
  const { date } = useFormat();
  const router = useRouter();
  const { services, lock, profile } = useApp();
  const status = useLoad(
    useCallback(
      async () => ({
        lastBackupOn: await services.settings.lastBackupOn(),
        locked: (await lock.status()).enabled,
      }),
      [services, lock],
    ),
  );
  const { lastBackupOn, locked } =
    status.status === 'ready' ? status.data : { lastBackupOn: null, locked: false };
  return (
    <Screen title={t('settings.title')} showBack>
      <Row
        icon="store"
        title={t('profile.title')}
        detail={profile.businessName || profile.ownerName || t('profile.none')}
        onPress={() => router.push('/settings/profile')}
      />
      <Row
        icon="archive"
        title={t('backup.title')}
        detail={lastBackupOn ? t('backup.last', { date: date(lastBackupOn) }) : t('backup.never')}
        onPress={() => router.push('/settings/data')}
      />
      <Row
        icon="lock-keyhole"
        title={t('lock.title')}
        detail={locked ? t('lock.on') : t('lock.off')}
        onPress={() => router.push('/settings/security')}
      />
      <LanguagePicker />
      <RyalForm />
    </Screen>
  );
}

function LanguagePicker() {
  const { t } = useTranslation();
  const { language: current } = useLanguage();
  const { setLanguage } = useApp();
  const { run } = useAction();

  return (
    <Section title={t('settings.language')}>
      <View style={styles.options} accessibilityRole="radiogroup">
        {languages.map((language: Language) => {
          const selected = language === current;
          const script = language === 'ar' || language === 'ary' ? 'arabic' : 'latin';
          return (
            <Pressable
              key={language}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              onPress={() => {
                if (!selected) void run(() => setLanguage(language));
              }}
              style={[styles.option, selected && styles.selected]}
            >
              <AppText
                variant="label"
                style={[styles.optionLabel, { fontFamily: fontFamilies[script].medium }]}
              >
                {languageNames[language]}
              </AppText>
              {selected ? <Icon name="circle-check" /> : null}
            </Pressable>
          );
        })}
      </View>
    </Section>
  );
}

function RyalForm() {
  const { t } = useTranslation();
  const { ryal: settings, saveRyal } = useApp();
  const { money, ryal } = useFormat();
  const { run, busy } = useAction();
  const [rate, setRate] = useState<number | null>(settings.rate);
  const [invalid, setInvalid] = useState(false);

  const save = (next: number | null) => {
    if (next === null || !isRyalRate(next)) {
      setInvalid(true);
      return;
    }
    Keyboard.dismiss();
    setRate(next);
    void run(() => saveRyal({ ...settings, rate: next }), t('common.saved'));
  };

  return (
    <Section title={t('common.ryal')}>
      <Card style={styles.options}>
        <SwitchRow
          label={t('ryal.show')}
          hint={t('ryal.showHint')}
          value={settings.shown}
          onChange={(shown) => void run(() => saveRyal({ ...settings, shown }))}
        />
        {settings.shown ? (
          <>
            <QuantityField
              label={t('ryal.rate')}
              hint={t('ryal.rateHint')}
              value={rate}
              error={invalid ? t('validation.rate') : undefined}
              onChange={(next) => {
                setRate(next);
                setInvalid(false);
              }}
            />
            <AppText>{`${money(100)} = ${ryal(100)}`}</AppText>
            <Button label={t('common.save')} busy={busy} onPress={() => save(rate)} />
            {settings.rate === DEFAULT_RYAL_RATE ? null : (
              <Button
                variant="secondary"
                label={t('ryal.reset', { rate: DEFAULT_RYAL_RATE })}
                onPress={() => save(DEFAULT_RYAL_RATE)}
              />
            )}
          </>
        ) : null}
      </Card>
    </Section>
  );
}

const styles = StyleSheet.create({
  options: { gap: spacing.md },
  option: {
    minHeight: touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.beige,
    backgroundColor: colors.white,
  },
  selected: { borderColor: colors.burgundy },
  optionLabel: { flex: 1 },
});
