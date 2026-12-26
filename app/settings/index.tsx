import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Keyboard, Pressable, StyleSheet, View } from 'react-native';
import { z } from 'zod';

import { useApp } from '@/components/AppProvider';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Icon } from '@/components/Icon';
import { Screen } from '@/components/Screen';
import { TextField } from '@/components/TextField';
import { useToast } from '@/components/Toast';
import { useLanguage } from '@/hooks/useLanguage';
import { languageNames, languages, type Language } from '@/i18n/languages';
import { colors, fontFamilies, radius, spacing, touchTarget } from '@/theme';

const profileSchema = z.object({ ownerName: z.string().trim().max(30) });
type Profile = z.infer<typeof profileSchema>;

export default function SettingsScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  return (
    <Screen title={t('settings.title')} showBack>
      <LanguagePicker />
      <NameForm />
      {__DEV__ ? (
        <Button
          variant="secondary"
          label={t('settings.components')}
          onPress={() => router.push('/settings/components')}
        />
      ) : null}
    </Screen>
  );
}

function LanguagePicker() {
  const { t, i18n } = useTranslation();
  const { language: current } = useLanguage();
  const { setLanguage } = useApp();
  const showToast = useToast();

  const choose = async (language: Language) => {
    if (language === current) return;
    try {
      await setLanguage(language);
      showToast(i18n.t('settings.languageChanged'));
    } catch (error) {
      console.error('Could not save the language', error);
      showToast(t('errors.saveFailed'), 'error');
    }
  };

  return (
    <View style={styles.section} accessibilityRole="radiogroup">
      <AppText variant="heading" accessibilityRole="header">
        {t('settings.language')}
      </AppText>
      {languages.map((language) => {
        const selected = language === current;
        const script = language === 'ar' || language === 'ary' ? 'arabic' : 'latin';
        return (
          <Pressable
            key={language}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            onPress={() => void choose(language)}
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
  );
}

function NameForm() {
  const { t } = useTranslation();
  const { ownerName, setOwnerName } = useApp();
  const showToast = useToast();
  const { control, handleSubmit, reset, formState } = useForm<Profile>({
    resolver: zodResolver(profileSchema),
    defaultValues: { ownerName },
  });

  const save = handleSubmit(async (profile) => {
    try {
      await setOwnerName(profile.ownerName);
      reset(profile);
      Keyboard.dismiss();
      showToast(t('common.saved'));
    } catch (error) {
      console.error('Could not save the name', error);
      showToast(t('errors.saveFailed'), 'error');
    }
  });

  return (
    <Card style={styles.section}>
      <Controller
        control={control}
        name="ownerName"
        render={({ field }) => (
          <TextField
            label={t('settings.yourName')}
            hint={t('settings.yourNameHint')}
            error={formState.errors.ownerName ? t('errors.nameTooLong') : undefined}
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            autoComplete="given-name"
            returnKeyType="done"
            onSubmitEditing={() => void save()}
          />
        )}
      />
      <Button
        label={t('common.save')}
        busy={formState.isSubmitting}
        onPress={() => void save()}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.md },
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
