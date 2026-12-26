import { Image, Pressable, StyleSheet, View } from 'react-native';

import { colors, radius, spacing, touchTarget } from '@/theme';

import { useApp } from './AppProvider';
import { AppText } from './AppText';
import { Icon, type IconName } from './Icon';

interface RowProps {
  title: string;
  detail?: string | null;
  /** Placed at the end, usually an amount. */
  value?: string;
  valueDetail?: string | null;
  icon?: IconName;
  /** Shown instead of the icon. */
  photo?: string | null;
  onPress?: () => void;
}

/** One line of a list. It shows an arrow when it opens something. */
export function Row({ title, detail, value, valueDetail, icon, photo, onPress }: RowProps) {
  const { services } = useApp();
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      {photo ? (
        <Image source={{ uri: services.photos.uri(photo) }} style={styles.picture} />
      ) : icon ? (
        <View style={[styles.picture, styles.icon]}>
          <Icon name={icon} size={24} />
        </View>
      ) : null}
      <View style={styles.text}>
        <AppText variant="label">{title}</AppText>
        {detail ? <AppText variant="caption">{detail}</AppText> : null}
      </View>
      {value ? (
        <View style={styles.value}>
          <AppText variant="heading" color="burgundy" align="end">
            {value}
          </AppText>
          {valueDetail ? (
            <AppText variant="caption" align="end">
              {valueDetail}
            </AppText>
          ) : null}
        </View>
      ) : null}
      {onPress && !value ? <Icon name="forward" size={22} color="dustyRose" /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: touchTarget + spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.beige,
    backgroundColor: colors.white,
  },
  pressed: { backgroundColor: colors.beige },
  picture: { width: 48, height: 48, borderRadius: radius.md, backgroundColor: colors.beige },
  icon: { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.cream },
  text: { flex: 1 },
  value: { maxWidth: '48%' },
});
