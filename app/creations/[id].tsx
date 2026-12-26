import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';

import { AmountFact, AmountText } from '@/components/Amount';
import { useApp } from '@/components/AppProvider';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Chips } from '@/components/Chips';
import { DataScreen } from '@/components/DataScreen';
import { PhotoGallery } from '@/components/PhotoGallery';
import { RecordActions } from '@/components/RecordActions';
import { Fact, Section } from '@/components/Section';
import { useSharing } from '@/features/catalog/useSharing';
import { CostSummary, PriceSummary } from '@/features/creations/PriceSummary';
import { calculatePrice } from '@/features/creations/pricing';
import { creationStatuses } from '@/features/creations/types';
import { useAction } from '@/hooks/useAction';
import { useFormat } from '@/hooks/useFormat';
import { toDayKey } from '@/utils/date';

export default function CreationScreen() {
  const { t } = useTranslation();
  const format = useFormat();
  const { services } = useApp();
  const router = useRouter();
  const { run, busy } = useAction();
  const { sharePdf, sharePhoto, shareDescription } = useSharing();
  const { id } = useLocalSearchParams<{ id: string }>();
  const load = useCallback(() => services.creations.get(id), [services, id]);

  return (
    <DataScreen title={({ name }) => name} load={load}>
      {(creation, reload) => {
        const breakdown = calculatePrice(creation);
        const priceMinor = breakdown.finalPriceMinor;
        const publicPiece = {
          name: creation.name,
          description: creation.description,
          priceMinor,
          photos: creation.photos,
        };
        return (
          <>
            <PhotoGallery photos={creation.photos} />
            <Card>
              {priceMinor === null ? null : <AmountText amount={priceMinor} />}
              {creation.description ? <AppText>{creation.description}</AppText> : null}
              <Fact label={t('creations.createdOn')} value={format.date(creation.createdOn)} />
              {creation.soldOn ? (
                <Fact label={t('creations.soldOn')} value={format.date(creation.soldOn)} />
              ) : null}
            </Card>
            <Section title={t('creations.status')}>
              <Chips
                label={t('creations.status')}
                value={creation.status}
                options={creationStatuses.map((value) => ({
                  value,
                  label: t(`status.${value}`),
                }))}
                onChange={(status) =>
                  void run(async () => {
                    const soldOn = status === 'sold' ? toDayKey(new Date()) : null;
                    await services.creations.setStatus(id, status, soldOn);
                    reload();
                  }, t('common.saved'))
                }
              />
            </Section>

            <Section title={t('sharing.title')}>
              {creation.photos.length > 0 ? (
                <Button
                  icon="image"
                  busy={busy}
                  label={t('sharing.photo')}
                  onPress={() => void run(() => sharePhoto(creation.photos[0]))}
                />
              ) : null}
              <Button
                icon="message-circle"
                variant="secondary"
                label={t('sharing.text')}
                onPress={() => void run(() => shareDescription(publicPiece))}
              />
              <Button
                icon="file-text"
                variant="secondary"
                busy={busy}
                label={t('sharing.pdf')}
                onPress={() => void run(() => sharePdf([publicPiece], true))}
              />
            </Section>

            <Section title={t('creations.private')}>
              <AppText variant="caption">{t('creations.privateText')}</AppText>
              {creation.materials.length + creation.extras.length > 0 ? (
                <Card>
                  {creation.materials.map((item, index) => (
                    <Fact
                      key={`material-${index}`}
                      label={item.name}
                      value={format.money(item.costMinor)}
                      detail={format.quantity(item.quantity, item.unit)}
                    />
                  ))}
                  {creation.extras.map((item, index) => (
                    <AmountFact key={`extra-${index}`} label={item.label} amount={item.costMinor} />
                  ))}
                </Card>
              ) : null}
              <CostSummary breakdown={breakdown} laborMinor={creation.laborMinor} />
              <PriceSummary breakdown={breakdown} />
              {creation.notes ? <AppText>{creation.notes}</AppText> : null}
            </Section>

            <RecordActions
              editLabel={t('creations.edit')}
              editHref={`/creations/edit?id=${id}`}
              deleteLabel={t('creations.delete')}
              deleteText={t('creations.deleteText')}
              onDelete={() => services.creations.remove(id)}
            >
              <Button
                icon="clipboard-list"
                variant="secondary"
                label={t('creations.order')}
                onPress={() => router.push(`/orders/edit?creationId=${id}`)}
              />
            </RecordActions>
          </>
        );
      }}
    </DataScreen>
  );
}
