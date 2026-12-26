import { useRouter } from 'expo-router';
import type { PropsWithChildren, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, maxContentWidth, spacing } from '@/theme';

import { AppText } from './AppText';
import { DirectionView } from './DirectionView';
import { IconButton } from './IconButton';

interface ScreenProps {
  title: string;
  subtitle?: string;
  /** Pages opened on top of a tab show a back button. */
  showBack?: boolean;
  /** Placed at the end of the title row. */
  action?: ReactNode;
}

/** The frame of every page: safe areas, title row, scrolling and margins. */
export function Screen({
  title,
  subtitle,
  showBack = false,
  action,
  children,
}: PropsWithChildren<ScreenProps>) {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  return (
    <DirectionView style={[styles.root, { paddingTop: insets.top }]}>
      <KeyboardAvoidingView
        style={styles.fill}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[
            styles.content,
            // Tab pages end above the tab bar, which already covers this area.
            { paddingBottom: spacing.xxl + (showBack ? insets.bottom : 0) },
          ]}
        >
          <View style={[styles.header, showBack && styles.headerWithBack]}>
            {showBack ? (
              <IconButton icon="back" label={t('common.back')} onPress={goBack} />
            ) : null}
            <View style={styles.titles}>
              <AppText variant="display" color="burgundy" accessibilityRole="header">
                {title}
              </AppText>
              {subtitle ? <AppText>{subtitle}</AppText> : null}
            </View>
            {action}
          </View>
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </DirectionView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.cream },
  fill: { flex: 1 },
  content: {
    flexGrow: 1,
    width: '100%',
    maxWidth: maxContentWidth,
    alignSelf: 'center',
    gap: spacing.lg,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  // Lines the arrow itself up with the page margin.
  headerWithBack: { marginStart: -spacing.md },
  titles: { flex: 1 },
});
