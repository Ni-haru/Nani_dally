import { useRouter, type Href } from 'expo-router';
import type { PropsWithChildren, ReactElement, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { LoadState } from '@/hooks/useLoad';
import { colors, maxContentWidth, spacing } from '@/theme';

import { AppText } from './AppText';
import { Button } from './Button';
import { DirectionView } from './DirectionView';
import { EmptyState, type EmptyStateProps } from './EmptyState';
import { IconButton } from './IconButton';
import { Unavailable } from './Loaded';
import { SearchBar, type SearchBarProps } from './SearchBar';

interface ScreenProps {
  title: string;
  subtitle?: string;
  /** Pages opened on top of a tab show a back button. */
  showBack?: boolean;
  /** Replaces going back to the previous page. */
  onBack?: () => void;
  /** Placed at the end of the title row. */
  action?: ReactNode;
}

/** Tab pages end above the tab bar, which already covers the phone's edge. */
function useBottomEdge({ showBack }: ScreenProps) {
  const insets = useSafeAreaInsets();
  return showBack ? insets.bottom : 0;
}

function Frame({ children }: PropsWithChildren) {
  const insets = useSafeAreaInsets();
  return (
    <DirectionView style={[styles.root, { paddingTop: insets.top }]}>
      <KeyboardAvoidingView
        style={styles.fill}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {children}
      </KeyboardAvoidingView>
    </DirectionView>
  );
}

function Header({ title, subtitle, showBack = false, onBack, action }: ScreenProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const goBack = () => {
    if (onBack) onBack();
    else if (router.canGoBack()) router.back();
    else router.replace('/');
  };
  return (
    <View style={[styles.header, showBack && styles.headerWithBack]}>
      {showBack ? <IconButton icon="back" label={t('common.back')} onPress={goBack} /> : null}
      <View style={styles.titles}>
        <AppText variant="display" color="burgundy" accessibilityRole="header">
          {title}
        </AppText>
        {subtitle ? <AppText>{subtitle}</AppText> : null}
      </View>
      {action}
    </View>
  );
}

/** The frame of every page: safe areas, title row, scrolling and margins. */
export function Screen({ children, ...props }: PropsWithChildren<ScreenProps>) {
  const paddingBottom = spacing.xxl + useBottomEdge(props);
  return (
    <Frame>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.content, { paddingBottom }]}
      >
        <Header {...props} />
        {children}
      </ScrollView>
    </Frame>
  );
}

interface ListScreenProps<Item extends { id: string }> extends ScreenProps {
  state: LoadState<Item[]>;
  renderItem: (item: Item, index: number) => ReactElement;
  /** Shown between the title and the search: filters, totals. */
  top?: ReactNode;
  search?: SearchBarProps;
  /** Whether a filter other than the search is on. */
  filtered?: boolean;
  /** The message of a list that has nothing in it yet. */
  empty: EmptyStateProps;
  /** The floating button. */
  add?: { label: string; href: Href };
  columns?: 1 | 2;
}

/** The same frame for long lists. Only the visible rows are drawn. */
export function ListScreen<Item extends { id: string }>({
  state,
  renderItem,
  top,
  search,
  filtered = false,
  empty,
  add,
  columns = 1,
  ...props
}: ListScreenProps<Item>) {
  const { t } = useTranslation();
  const router = useRouter();
  const edge = useBottomEdge(props);
  const items = state.status === 'ready' ? state.data : [];
  const narrowed = filtered || Boolean(search?.value.trim());

  return (
    <Frame>
      <FlatList
        data={items}
        keyExtractor={({ id }) => id}
        numColumns={columns}
        columnWrapperStyle={columns > 1 ? styles.columns : undefined}
        renderItem={({ item, index }) => renderItem(item, index)}
        keyboardShouldPersistTaps="handled"
        // Leaves room so the floating button never covers the last item.
        contentContainerStyle={[
          styles.content,
          styles.listContent,
          { paddingBottom: spacing.xxl + edge + (add ? 72 : 0) },
        ]}
        ListHeaderComponent={
          <View style={styles.top}>
            <Header {...props} />
            {top}
            {search ? <SearchBar {...search} /> : null}
          </View>
        }
        ListEmptyComponent={
          state.status !== 'ready' ? (
            <Unavailable state={state} />
          ) : narrowed ? (
            <EmptyState
              icon="search"
              title={t('common.nothingFound')}
              text={t('common.tryOther')}
            />
          ) : (
            <EmptyState {...empty} />
          )
        }
      />
      {add ? (
        <View pointerEvents="box-none" style={[styles.add, { bottom: spacing.lg + edge }]}>
          <Button icon="plus" label={add.label} onPress={() => router.push(add.href)} />
        </View>
      ) : null}
    </Frame>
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
  listContent: { gap: spacing.md },
  top: { gap: spacing.lg, paddingBottom: spacing.xs },
  columns: { gap: spacing.md },
  add: { position: 'absolute', end: spacing.lg },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  // Lines the arrow itself up with the page margin.
  headerWithBack: { marginStart: -spacing.md },
  titles: { flex: 1 },
});
