import type { Control } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import type { z } from 'zod';

import { FormDate, FormMoney, FormQuantity, FormSwitch, FormText } from '@/components/form';
import { toDayKey } from '@/utils/date';

import type { purchaseSchema } from './schema';

type PurchaseForm = z.input<typeof purchaseSchema>;
export type PurchaseValues = z.output<typeof purchaseSchema>;

export const emptyPurchase = (): PurchaseForm => ({
  quantity: null,
  totalMinor: null,
  supplier: '',
  purchasedOn: toDayKey(new Date()),
  notes: '',
  addToExpenses: true,
});

interface PurchaseFieldsProps {
  control: Control<PurchaseForm, unknown, PurchaseValues>;
}

export function PurchaseFields({ control }: PurchaseFieldsProps) {
  const { t } = useTranslation();
  return (
    <>
      <FormQuantity control={control} name="quantity" label={t('materials.boughtQuantity')} />
      <FormMoney
        control={control}
        name="totalMinor"
        label={t('materials.totalPaid')}
        hint={t('materials.totalPaidHint')}
      />
      <FormText control={control} name="supplier" label={t('materials.supplier')} />
      <FormDate control={control} name="purchasedOn" label={t('materials.purchaseDate')} />
      <FormSwitch
        control={control}
        name="addToExpenses"
        label={t('materials.addToExpenses')}
        hint={t('materials.addToExpensesHint')}
      />
    </>
  );
}
