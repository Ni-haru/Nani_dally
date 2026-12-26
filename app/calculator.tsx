import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Screen } from '@/components/Screen';
import { keepPriceDraft } from '@/features/creations/priceDraft';
import { PriceEditor } from '@/features/creations/PriceEditor';
import { emptyPrice, priceSchema } from '@/features/creations/schema';

export default function CalculatorScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const form = useForm({ resolver: zodResolver(priceSchema), defaultValues: emptyPrice });
  const saveAsCreation = form.handleSubmit((price) => {
    keepPriceDraft(price);
    router.replace('/creations/edit');
  });
  return (
    <Screen title={t('pricing.title')} showBack>
      <AppText>{t('pricing.intro')}</AppText>
      <PriceEditor {...form} />
      <Button
        icon="shirt"
        label={t('pricing.saveAsCreation')}
        onPress={() => void saveAsCreation()}
      />
    </Screen>
  );
}
