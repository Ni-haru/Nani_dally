import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { AmountFact } from '@/components/Amount';
import { useApp } from '@/components/AppProvider';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { DataScreen } from '@/components/DataScreen';
import { DeleteButton } from '@/components/DeleteButton';
import { PhotoGallery } from '@/components/PhotoGallery';
import { RecordActions } from '@/components/RecordActions';
import { Row } from '@/components/Row';
import { Fact, Section } from '@/components/Section';
import { Sheet } from '@/components/Sheet';
import type { Purchase } from '@/features/materials/types';
import { useFormat } from '@/hooks/useFormat';

export default function MaterialScreen() {
  const { t } = useTranslation();
  const format = useFormat();
  const { services } = useApp();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [opened, setOpened] = useState<Purchase | null>(null);
  const load = useCallback(async () => {
    const material = await services.materials.get(id);
    if (!material) return null;
    const [purchases, uses] = await Promise.all([
      services.materials.listPurchases(id),
      services.materials.listUses(id),
    ]);
    return { material, purchases, uses };
  }, [services, id]);

  return (
    <DataScreen title={({ material }) => material.name} load={load}>
      {({ material, purchases, uses }, reload) => (
        <>
          <PhotoGallery photos={[material.photoPath]} />
          <Card>
            <Fact
              strong
              label={t('materials.inStock')}
              value={format.quantity(material.quantity, material.unit)}
            />
            <Fact
              label={t('expenses.category')}
              value={format.category(material.categoryKey, material.categoryName)}
            />
            {material.averageCostMinor === null ? null : (
              <AmountFact
                label={t('materials.averagePrice', { unit: format.unit(material.unit) })}
                amount={Math.round(material.averageCostMinor)}
              />
            )}
            {material.quantity < 0 ? (
              <AppText color="burgundy">{t('materials.negative')}</AppText>
            ) : null}
            {material.notes ? <AppText>{material.notes}</AppText> : null}
          </Card>
          <Button
            icon="shopping-basket"
            label={t('materials.buyMore')}
            onPress={() => router.push(`/materials/purchase?materialId=${id}`)}
          />

          <Section title={t('materials.purchases')}>
            {purchases.length === 0 ? <AppText>{t('materials.noPurchases')}</AppText> : null}
            {purchases.map((purchase) => (
              <Row
                key={purchase.id}
                icon="shopping-basket"
                title={format.quantity(purchase.quantity, material.unit)}
                detail={format.date(purchase.purchasedOn)}
                value={format.money(purchase.totalMinor)}
                valueDetail={format.ryal(purchase.totalMinor)}
                onPress={() => setOpened(purchase)}
              />
            ))}
          </Section>

          <Section title={t('materials.uses')}>
            {uses.length === 0 ? <AppText>{t('materials.noUses')}</AppText> : null}
            {uses.map((use) => (
              <Row
                key={use.creationId}
                icon="shirt"
                title={use.creationName}
                detail={format.date(use.usedOn)}
                value={format.quantity(use.quantity, material.unit)}
                onPress={() => router.push(`/creations/${use.creationId}`)}
              />
            ))}
          </Section>

          <RecordActions
            editLabel={t('materials.edit')}
            editHref={`/materials/edit?id=${id}`}
            deleteLabel={t('materials.delete')}
            deleteText={t('materials.deleteText')}
            onDelete={() => services.materials.remove(id)}
          />

          <Sheet
            visible={opened !== null}
            title={t('materials.purchase')}
            onClose={() => setOpened(null)}
          >
            {opened ? (
              <>
                <Fact
                  label={t('materials.boughtQuantity')}
                  value={format.quantity(opened.quantity, material.unit)}
                />
                <AmountFact label={t('materials.totalPaid')} amount={opened.totalMinor} />
                <Fact label={t('materials.purchaseDate')} value={format.date(opened.purchasedOn)} />
                {opened.supplier ? (
                  <Fact label={t('materials.supplier')} value={opened.supplier} />
                ) : null}
                <DeleteButton
                  label={t('materials.deletePurchase')}
                  message={t('materials.deletePurchaseText')}
                  onDelete={() => services.materials.removePurchase(opened.id)}
                  onDeleted={() => {
                    setOpened(null);
                    reload();
                  }}
                />
              </>
            ) : null}
          </Sheet>
        </>
      )}
    </DataScreen>
  );
}
