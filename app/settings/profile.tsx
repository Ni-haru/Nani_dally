import { useTranslation } from 'react-i18next';
import { z } from 'zod';

import { useApp } from '@/components/AppProvider';
import { AppText } from '@/components/AppText';
import { FormText, SaveButton } from '@/components/form';
import { Screen } from '@/components/Screen';
import { Section } from '@/components/Section';
import { useSaveForm } from '@/hooks/useSaveForm';
import type { FormErrorKey } from '@/utils/validation';

const text = (length: number) =>
  z
    .string()
    .trim()
    .max(length, 'tooLong' satisfies FormErrorKey);

const profileSchema = z.object({
  ownerName: text(30),
  businessName: text(60),
  businessPhone: text(40),
  businessAddress: text(160),
});

export default function ProfileScreen() {
  const { t } = useTranslation();
  const { profile, saveProfile } = useApp();
  const { control, ...form } = useSaveForm(profileSchema, profile, saveProfile);
  return (
    <Screen title={t('profile.title')} showBack>
      <FormText
        control={control}
        name="ownerName"
        label={t('settings.yourName')}
        hint={t('settings.yourNameHint')}
        autoComplete="given-name"
      />
      <Section title={t('profile.business')}>
        <AppText>{t('profile.businessHint')}</AppText>
        <FormText control={control} name="businessName" label={t('profile.businessName')} />
        <FormText
          control={control}
          name="businessPhone"
          label={t('clients.phone')}
          inputMode="tel"
          autoComplete="tel"
        />
        <FormText control={control} name="businessAddress" label={t('profile.address')} multiline />
      </Section>
      <SaveButton {...form} />
    </Screen>
  );
}
