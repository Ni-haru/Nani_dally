import type { PropsWithChildren } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, maxContentWidth, radius, spacing } from '@/theme';

import { AppText } from './AppText';
import { DirectionView } from './DirectionView';
import { IconButton } from './IconButton';
import { useLocked } from './LockGate';

interface SheetProps {
  visible: boolean;
  title: string;
  onClose: () => void;
}

/** A panel that slides up from the bottom, close to the thumb. */
export function Sheet({ visible, title, onClose, children }: PropsWithChildren<SheetProps>) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const locked = useLocked();
  return (
    <Modal visible={visible && !locked} transparent animationType="fade" onRequestClose={onClose}>
      <DirectionView style={styles.root}>
        {/* The title bar already has a close button, so readers can skip this one. */}
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessible={false}
          importantForAccessibility="no"
        />
        <View
          accessibilityViewIsModal
          style={[styles.panel, { paddingBottom: insets.bottom + spacing.xl }]}
        >
          <View style={styles.header}>
            <AppText variant="title" accessibilityRole="header" style={styles.title}>
              {title}
            </AppText>
            <IconButton icon="x" label={t('common.close')} onPress={onClose} />
          </View>
          <ScrollView bounces={false} contentContainerStyle={styles.content}>
            {children}
          </ScrollView>
        </View>
      </DirectionView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end', backgroundColor: colors.overlay },
  panel: {
    width: '100%',
    maxWidth: maxContentWidth,
    maxHeight: '88%',
    alignSelf: 'center',
    backgroundColor: colors.cream,
    borderTopStartRadius: radius.lg,
    borderTopEndRadius: radius.lg,
    paddingTop: spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingStart: spacing.xl,
    paddingEnd: spacing.sm,
  },
  title: { flex: 1 },
  content: { gap: spacing.md, paddingHorizontal: spacing.xl, paddingTop: spacing.sm },
});
