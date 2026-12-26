import { zodResolver } from '@hookform/resolvers/zod';
import { useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { useApp } from '@/components/AppProvider';
import { Card } from '@/components/Card';
import { DataScreen } from '@/components/DataScreen';
import { FormPhoto, FormQuantity, FormSelect, FormText, SaveButton } from '@/components/form';
import { SwitchRow } from '@/components/SwitchRow';
import {
  emptyPurchase,
  PurchaseFields,
  type PurchaseValues,
} from '@/features/materials/PurchaseFields';
import { materialSchema, purchaseSchema } from '@/features/materials/schema';
import { standardUnits, type Material } from '@/features/materials/types';
import { useFormat } from '@/hooks/useFormat';
import { useLoad } from '@/hooks/useLoad';
import { useSaveForm } from '@/hooks/useSaveForm';
import { spacing } from '@/theme';

export default function EditMaterialScreen() {
  const { t } = useTranslation();
  const { services } = useApp();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const load = useCallback(
    async () => (id ? services.materials.get(id) : undefined),
    [services, id],
  );
  return (
    <DataScreen title={id ? t('materials.edit') : t('materials.add')} load={load}>
      {(material) => <MaterialForm material={material} />}
    </DataScreen>
  );
}

function MaterialForm({ material }: { material?: Material }) {
  const { t } = useTranslation();
  const format = useFormat();
  const { services } = useApp();
  const [units, setUnits] = useState<string[]>([
    ...new Set([...standardUnits, ...(material ? [material.unit] : [])]),
  ]);
  const [justBought, setJustBought] = useState(!material);
  const categories = useLoad(useCallback(() => services.categories.list('material'), [services]));

  const purchase = useForm({
    resolver: zodResolver(purchaseSchema),
    defaultValues: emptyPurchase(),
  });
  const { control, submit, busy } = useSaveForm(
    materialSchema,
    {
      name: material?.name ?? '',
      categoryId: material?.categoryId ?? null,
      photoPath: material?.photoPath ?? null,
      unit: material?.unit ?? 'meter',
      quantity: material?.quantity ?? null,
      notes: material?.notes ?? '',
    },
    async (values) => {
      if (material) return services.materials.update(material.id, values);
      if (!justBought) return services.materials.create(values, null);
      // The first purchase fills the stock.
      const bought: PurchaseValues = purchaseSchema.parse(purchase.getValues());
      return services.materials.create({ ...values, quantity: 0 }, bought);
    },
  );
  const save = async () => {
    // Check both parts, so every mistake is shown at once.
    if (justBought && !(await purchase.trigger())) await control.handleSubmit(() => {})();
    else submit();
  };

  return (
    <>
      <FormText control={control} name="name" label={t('materials.name')} />
      <FormSelect
        control={control}
        name="categoryId"
        label={t('expenses.category')}
        placeholder={t('common.choose')}
        options={format.categoryOptions(categories.status === 'ready' ? categories.data : [])}
      />
      <FormSelect
        control={control}
        name="unit"
        label={t('materials.unit')}
        placeholder={t('common.choose')}
        options={units.map((unit) => ({ id: unit, title: format.unit(unit) }))}
        createLabel={t('materials.otherUnit')}
        onCreate={async (name) => {
          const unit = name.trim();
          setUnits([...new Set([...units, unit])]);
          return unit;
        }}
      />
      <FormPhoto control={control} name="photoPath" label={t('photos.one')} />
      {material ? null : (
        <Card style={{ gap: spacing.lg }}>
          <SwitchRow
            label={t('materials.justBought')}
            hint={t('materials.justBoughtHint')}
            value={justBought}
            onChange={setJustBought}
          />
          {justBought ? <PurchaseFields control={purchase.control} /> : null}
        </Card>
      )}
      {justBought ? null : (
        <FormQuantity
          control={control}
          name="quantity"
          label={t('materials.quantityLeft')}
          hint={t('materials.quantityLeftHint')}
        />
      )}
      <FormText control={control} name="notes" label={t('common.notes')} multiline />
      <SaveButton busy={busy} submit={() => void save()} />
    </>
  );
}
