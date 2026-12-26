import { useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Image, StyleSheet } from 'react-native';

import { useApp } from '@/components/AppProvider';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { CreationCard } from '@/components/CreationCard';
import { Row } from '@/components/Row';
import { ListScreen, Screen } from '@/components/Screen';
import { SwitchRow } from '@/components/SwitchRow';
import { useSharing } from '@/features/catalog/useSharing';
import type { CreationSummary } from '@/features/creations/types';
import { useAction } from '@/hooks/useAction';
import { useFormat } from '@/hooks/useFormat';
import { useLoad } from '@/hooks/useLoad';
import { colors, radius, spacing } from '@/theme';

const noCreations: CreationSummary[] = [];

/** Two steps on one page: choose the pieces, then check and share. */
export default function CatalogScreen() {
  const { t } = useTranslation();
  const { services } = useApp();
  const [selected, setSelected] = useState<string[]>([]);
  const [previewing, setPreviewing] = useState(false);
  const state = useLoad(useCallback(() => services.creations.list(), [services]));
  const creations = state.status === 'ready' ? state.data : noCreations;
  // In the order she tapped them.
  const pieces = selected.flatMap((id) => creations.find((item) => item.id === id) ?? []);

  if (previewing && pieces.length > 0) {
    return <Preview pieces={pieces} onBack={() => setPreviewing(false)} />;
  }
  const allSelected = creations.length > 0 && selected.length === creations.length;
  return (
    <ListScreen
      title={t('catalog.title')}
      showBack
      columns={2}
      state={state}
      renderItem={(creation) => (
        <CreationCard
          creation={creation}
          selected={selected.includes(creation.id)}
          onPress={() =>
            setSelected((ids) =>
              ids.includes(creation.id)
                ? ids.filter((id) => id !== creation.id)
                : [...ids, creation.id],
            )
          }
        />
      )}
      top={
        creations.length ? (
          <>
            <AppText>{t('catalog.choose')}</AppText>
            <Button
              variant="secondary"
              label={allSelected ? t('catalog.selectNone') : t('catalog.selectAll')}
              onPress={() => setSelected(allSelected ? [] : creations.map(({ id }) => id))}
            />
            <Button
              icon="book-open"
              disabled={pieces.length === 0}
              label={`${t('catalog.preview')} (${pieces.length})`}
              onPress={() => setPreviewing(true)}
            />
          </>
        ) : null
      }
      empty={{ icon: 'book-open', title: t('creations.emptyTitle'), text: t('catalog.emptyText') }}
    />
  );
}

function Preview({ pieces, onBack }: { pieces: CreationSummary[]; onBack: () => void }) {
  const { t } = useTranslation();
  const { money } = useFormat();
  const { services, profile } = useApp();
  const router = useRouter();
  const { run, busy } = useAction();
  const { sharePdf } = useSharing();
  const [withPrices, setWithPrices] = useState(true);

  const share = () =>
    run(async () => {
      const full = [];
      for (const piece of pieces) {
        full.push({ ...piece, photos: (await services.creations.get(piece.id))?.photos ?? [] });
      }
      await sharePdf(full, withPrices);
    });

  return (
    <Screen title={t('catalog.preview')} showBack onBack={onBack}>
      <Row
        icon="store"
        title={profile.businessName || t('catalog.addBusiness')}
        detail={[profile.businessPhone, profile.businessAddress].filter(Boolean).join(' · ')}
        onPress={() => router.push('/settings/profile')}
      />
      <SwitchRow label={t('catalog.showPrices')} value={withPrices} onChange={setWithPrices} />
      <AppText variant="caption">{t('catalog.privacy')}</AppText>
      <Button icon="share-2" label={t('catalog.share')} busy={busy} onPress={() => void share()} />
      {pieces.map((piece) => (
        <Card key={piece.id} style={styles.piece}>
          {piece.photo ? (
            <Image source={{ uri: services.photos.uri(piece.photo) }} style={styles.photo} />
          ) : null}
          <AppText variant="title" align="center" color="burgundy">
            {piece.name}
          </AppText>
          {piece.description ? <AppText align="center">{piece.description}</AppText> : null}
          {withPrices && piece.priceMinor !== null ? (
            <AppText variant="heading" align="center">
              {money(piece.priceMinor)}
            </AppText>
          ) : null}
        </Card>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  piece: { gap: spacing.sm },
  photo: {
    width: '100%',
    aspectRatio: 0.9,
    borderRadius: radius.md,
    backgroundColor: colors.beige,
  },
});
