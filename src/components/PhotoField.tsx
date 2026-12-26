import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Image, Pressable, StyleSheet, View } from 'react-native';

import { usePhotoPicker } from '@/hooks/usePhotoPicker';
import { colors, radius, spacing } from '@/theme';

import { useApp } from './AppProvider';
import { AppText } from './AppText';
import { Button } from './Button';
import { Icon } from './Icon';
import { Sheet } from './Sheet';

interface PhotoFieldProps {
  label: string;
  value: string[];
  onChange: (photos: string[]) => void;
  /** Allow several photos. The first one is the cover. */
  multiple?: boolean;
}

export function PhotoField({ label, value: photos, onChange, multiple = false }: PhotoFieldProps) {
  const { t } = useTranslation();
  const { services } = useApp();
  const [choosing, setChoosing] = useState(false);
  const { pick, busy } = usePhotoPicker((names) =>
    onChange(multiple ? [...photos, ...names] : names.slice(0, 1)),
  );
  const start = (source: 'camera' | 'library') => {
    setChoosing(false);
    void pick(source, multiple);
  };

  return (
    <View style={styles.field}>
      <AppText variant="label">{label}</AppText>
      <View style={styles.grid}>
        {photos.map((name) => (
          <View key={name}>
            <Image source={{ uri: services.photos.uri(name) }} style={styles.photo} />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('photos.remove')}
              hitSlop={10}
              onPress={() => onChange(photos.filter((photo) => photo !== name))}
              style={styles.remove}
            >
              <Icon name="x" size={18} color="white" />
            </Pressable>
          </View>
        ))}
        {multiple || photos.length === 0 ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('photos.add')}
            accessibilityState={{ busy }}
            disabled={busy}
            onPress={() => setChoosing(true)}
            style={[styles.photo, styles.add]}
          >
            <Icon name="camera" size={30} color="dustyRose" />
            <AppText variant="caption" align="center">
              {busy ? t('common.loading') : t('photos.add')}
            </AppText>
          </Pressable>
        ) : null}
      </View>
      <Sheet visible={choosing} title={label} onClose={() => setChoosing(false)}>
        <Button icon="camera" label={t('photos.take')} onPress={() => start('camera')} />
        <Button
          icon="image"
          variant="secondary"
          label={t('photos.choose')}
          onPress={() => start('library')}
        />
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: spacing.sm },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  photo: { width: 100, height: 100, borderRadius: radius.md, backgroundColor: colors.beige },
  add: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    padding: spacing.xs,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.dustyRose,
    backgroundColor: colors.white,
  },
  remove: {
    position: 'absolute',
    top: -6,
    end: -6,
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
    backgroundColor: colors.burgundy,
  },
});
