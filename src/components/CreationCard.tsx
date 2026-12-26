import { Image, Pressable, StyleSheet, View } from 'react-native';

import type { CreationSummary } from '@/features/creations/types';
import { useFormat } from '@/hooks/useFormat';
import { colors, radius, spacing } from '@/theme';

import { useApp } from './AppProvider';
import { AppText } from './AppText';
import { Icon } from './Icon';
import { StatusBadge } from './StatusBadge';

interface CreationCardProps {
  creation: CreationSummary;
  onPress: () => void;
  /** Set while choosing pieces for a catalog. */
  selected?: boolean;
}

export function CreationCard({ creation, onPress, selected }: CreationCardProps) {
  const { services } = useApp();
  const { money } = useFormat();
  const choosing = selected !== undefined;
  return (
    <Pressable
      accessibilityRole={choosing ? 'checkbox' : 'button'}
      accessibilityState={choosing ? { checked: selected } : undefined}
      accessibilityLabel={creation.name}
      onPress={onPress}
      style={[styles.card, selected && styles.selected]}
    >
      {creation.photo ? (
        <Image source={{ uri: services.photos.uri(creation.photo) }} style={styles.photo} />
      ) : (
        <View style={[styles.photo, styles.noPhoto]}>
          <Icon name="shirt" size={44} color="dustyRose" />
        </View>
      )}
      {choosing ? (
        <View style={[styles.check, selected && styles.checked]}>
          {selected ? <Icon name="check" size={20} color="white" /> : null}
        </View>
      ) : null}
      <View style={styles.text}>
        <AppText variant="label" numberOfLines={2}>
          {creation.name}
        </AppText>
        {creation.priceMinor === null ? null : (
          <AppText color="burgundy">{money(creation.priceMinor)}</AppText>
        )}
        {choosing ? null : <StatusBadge status={creation.status} />}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    // Keeps a lone last piece at half width.
    maxWidth: '48.5%',
    overflow: 'hidden',
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.beige,
    backgroundColor: colors.white,
  },
  selected: { borderColor: colors.burgundy },
  photo: { width: '100%', aspectRatio: 0.85, backgroundColor: colors.beige },
  noPhoto: { alignItems: 'center', justifyContent: 'center' },
  text: { padding: spacing.md, gap: spacing.xs },
  check: {
    position: 'absolute',
    top: spacing.sm,
    end: spacing.sm,
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
    borderWidth: 2,
    borderColor: colors.burgundy,
    backgroundColor: colors.white,
  },
  checked: { backgroundColor: colors.burgundy },
});
