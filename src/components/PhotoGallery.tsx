import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Image, Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, radius, spacing } from '@/theme';

import { useApp } from './AppProvider';
import { DirectionView } from './DirectionView';
import { IconButton } from './IconButton';
import { useLocked } from './LockGate';

/** One large photo with the others below it. Tapping a photo fills the screen. */
export function PhotoGallery({ photos: names }: { photos: (string | null)[] }) {
  const { t } = useTranslation();
  const { services } = useApp();
  const insets = useSafeAreaInsets();
  const locked = useLocked();
  const [opened, setOpened] = useState<string | null>(null);
  const photos = names.filter((name) => name !== null);
  if (photos.length === 0) return null;
  const [cover, ...others] = photos;
  return (
    <View style={styles.gallery}>
      <Pressable
        accessibilityRole="imagebutton"
        accessibilityLabel={t('photos.open')}
        onPress={() => setOpened(cover)}
      >
        <Image source={{ uri: services.photos.uri(cover) }} style={styles.cover} />
      </Pressable>
      {others.length ? (
        <View style={styles.row}>
          {others.map((name) => (
            <Pressable
              key={name}
              accessibilityRole="imagebutton"
              accessibilityLabel={t('photos.open')}
              onPress={() => setOpened(name)}
            >
              <Image source={{ uri: services.photos.uri(name) }} style={styles.small} />
            </Pressable>
          ))}
        </View>
      ) : null}
      <Modal
        visible={opened !== null && !locked}
        transparent
        animationType="fade"
        onRequestClose={() => setOpened(null)}
      >
        <DirectionView style={[styles.full, { paddingTop: insets.top }]}>
          <View style={styles.close}>
            <IconButton
              icon="x"
              color="white"
              label={t('common.close')}
              onPress={() => setOpened(null)}
            />
          </View>
          {opened ? (
            <Image
              source={{ uri: services.photos.uri(opened) }}
              resizeMode="contain"
              style={styles.fullPhoto}
            />
          ) : null}
        </DirectionView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  gallery: { gap: spacing.md },
  cover: {
    width: '100%',
    aspectRatio: 0.9,
    borderRadius: radius.lg,
    backgroundColor: colors.beige,
  },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  small: { width: 76, height: 76, borderRadius: radius.md, backgroundColor: colors.beige },
  full: { flex: 1, backgroundColor: colors.brown },
  close: { alignItems: 'flex-end', padding: spacing.sm },
  fullPhoto: { flex: 1, width: '100%' },
});
