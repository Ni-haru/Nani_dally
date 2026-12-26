import { useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { useApp } from '@/components/AppProvider';
import { SaveButton } from '@/components/form';
import { Screen } from '@/components/Screen';
import { emptyPurchase, PurchaseFields } from '@/features/materials/PurchaseFields';
import { purchaseSchema } from '@/features/materials/schema';
import { useSaveForm } from '@/hooks/useSaveForm';

export default function PurchaseScreen() {
  const { t } = useTranslation();
  const { services } = useApp();
  const { materialId } = useLocalSearchParams<{ materialId: string }>();
  const { control, ...form } = useSaveForm(purchaseSchema, emptyPurchase(), (values) =>
    services.materials.addPurchase(materialId, values),
  );
  return (
    <Screen title={t('materials.buyMore')} showBack>
      <PurchaseFields control={control} />
      <SaveButton {...form} />
    </Screen>
  );
}
