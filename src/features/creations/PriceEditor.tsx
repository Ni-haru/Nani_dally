import { useCallback, useState, type PropsWithChildren, type ReactNode } from 'react';
import { useFieldArray, useWatch, type UseFormReturn } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { useApp } from '@/components/AppProvider';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { FormMoney, FormQuantity, FormText } from '@/components/form';
import { IconButton } from '@/components/IconButton';
import { QuantityField } from '@/components/QuantityField';
import { Section } from '@/components/Section';
import { SelectField } from '@/components/SelectField';
import type { Material } from '@/features/materials/types';
import { useFormat } from '@/hooks/useFormat';
import { useLoad } from '@/hooks/useLoad';
import { spacing } from '@/theme';

import { calculatePrice, costOfUse, priceWithMargin } from './pricing';
import { CostSummary, PriceSummary } from './PriceSummary';
import { toPriceInput, type PriceForm } from './schema';
import type { PriceInput } from './types';

const noMaterials: Material[] = [];

type Form = Pick<
  UseFormReturn<PriceForm, unknown, PriceInput>,
  'control' | 'getValues' | 'setValue'
>;

/** Materials, other costs and labor go in; cost, price and profit come out. */
export function PriceEditor({ control, getValues, setValue }: Form) {
  const { t } = useTranslation();
  const format = useFormat();
  const { services } = useApp();
  const stock = useLoad(useCallback(() => services.materials.list(), [services]));
  const materials = stock.status === 'ready' ? stock.data : noMaterials;
  const used = useFieldArray({ control, name: 'materials' });
  const extras = useFieldArray({ control, name: 'extras' });
  /** While set, the selling price follows the costs. */
  const [margin, setMargin] = useState<number | null>(null);

  // `compute` receives every field, so the result is complete.
  const price = useWatch({ control, compute: toPriceInput });
  const breakdown = calculatePrice(price);

  const followMargin = (percent = margin) => {
    if (percent === null || Number.isNaN(percent)) return;
    const { productionMinor } = calculatePrice(toPriceInput(getValues()));
    setValue('sellingPriceMinor', priceWithMargin(productionMinor, percent));
  };

  return (
    <>
      <Section title={t('pricing.materials')}>
        {used.fields.map(({ id, materialId, name, unit }, index) => {
          const material = materials.find((item) => item.id === materialId);
          return (
            <CostCard
              key={id}
              title={
                <AppText variant="heading" style={styles.fill}>
                  {name}
                </AppText>
              }
              onRemove={() => {
                used.remove(index);
                followMargin();
              }}
            >
              <FormQuantity
                control={control}
                name={`materials.${index}.quantity`}
                label={t('pricing.quantityUsed')}
                hint={
                  material &&
                  t('pricing.inStock', { amount: format.quantity(material.quantity, unit) })
                }
                footer={<AppText style={styles.unit}>{format.unit(unit)}</AppText>}
                onChanged={(quantity) => {
                  // The cost follows the quantity, and can still be corrected below.
                  if (quantity && material?.averageCostMinor) {
                    const cost = costOfUse(quantity, material.averageCostMinor);
                    setValue(`materials.${index}.costMinor`, cost);
                  }
                  followMargin();
                }}
              />
              <FormMoney
                control={control}
                name={`materials.${index}.costMinor`}
                label={t('pricing.cost')}
                onChanged={() => followMargin()}
              />
            </CostCard>
          );
        })}
        {materials.length ? (
          <SelectField
            icon="plus"
            label={t('pricing.addMaterial')}
            placeholder={t('common.choose')}
            value={null}
            onChange={(id) => {
              const material = materials.find((item) => item.id === id);
              if (!material) return;
              const { name, unit } = material;
              used.append({ materialId: id, name, unit, quantity: null, costMinor: null });
            }}
            options={materials.map(({ id, name, quantity, unit }) => ({
              id,
              title: name,
              detail: format.quantity(quantity, unit),
            }))}
          />
        ) : (
          <AppText>{t('pricing.noMaterials')}</AppText>
        )}
      </Section>

      <Section title={t('pricing.extras')}>
        {extras.fields.map(({ id }, index) => (
          <CostCard
            key={id}
            title={
              <View style={styles.fill}>
                <FormText
                  control={control}
                  name={`extras.${index}.label`}
                  label={t('pricing.extraName')}
                />
              </View>
            }
            onRemove={() => {
              extras.remove(index);
              followMargin();
            }}
          >
            <FormMoney
              control={control}
              name={`extras.${index}.costMinor`}
              label={t('pricing.cost')}
              onChanged={() => followMargin()}
            />
          </CostCard>
        ))}
        <Button
          icon="plus"
          variant="secondary"
          label={t('pricing.addExtra')}
          onPress={() => extras.append({ label: '', costMinor: null })}
        />
      </Section>

      <FormMoney
        control={control}
        name="laborMinor"
        label={t('pricing.labor')}
        onChanged={() => followMargin()}
      />
      <CostSummary breakdown={breakdown} laborMinor={price.laborMinor} />

      <Section title={t('pricing.sellingTitle')}>
        <QuantityField
          label={t('pricing.margin')}
          hint={t('pricing.marginHint')}
          value={margin}
          error={margin !== null && Number.isNaN(margin) ? t('validation.number') : undefined}
          footer={<AppText style={styles.unit}>%</AppText>}
          onChange={(percent) => {
            setMargin(percent);
            followMargin(percent);
          }}
        />
        <FormMoney
          control={control}
          name="sellingPriceMinor"
          label={t('pricing.selling')}
          // Her own price wins over the calculated one.
          onChanged={() => setMargin(null)}
        />
        <FormMoney control={control} name="discountMinor" label={t('pricing.discount')} />
        <FormMoney
          control={control}
          name="deliveryMinor"
          label={t('pricing.delivery')}
          hint={t('pricing.deliveryHint')}
        />
      </Section>
      <PriceSummary breakdown={breakdown} />
    </>
  );
}

interface CostCardProps {
  title: ReactNode;
  onRemove: () => void;
}

function CostCard({ title, onRemove, children }: PropsWithChildren<CostCardProps>) {
  const { t } = useTranslation();
  return (
    <Card style={styles.card}>
      <View style={styles.title}>
        {title}
        <IconButton icon="x" label={t('pricing.remove')} onPress={onRemove} />
      </View>
      {children}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md },
  title: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  fill: { flex: 1 },
  unit: { paddingHorizontal: spacing.lg },
});
