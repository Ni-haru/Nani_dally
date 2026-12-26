import { Platform, View, type ViewProps } from 'react-native';

import { useLanguage } from '@/hooks/useLanguage';

/**
 * Sets the reading direction for everything inside it.
 *
 * The direction is a layout style rather than `I18nManager.forceRTL`, so the
 * language can change instantly, without restarting the app, and it also works
 * in Expo Go. Modals are drawn outside the screen, so each one needs its own.
 *
 * Inside, use `start`/`end` (never `left`/`right`) so layouts mirror themselves.
 */
export function DirectionView({ style, ...props }: ViewProps) {
  const { direction } = useLanguage();
  const webOnly = Platform.OS === 'web' ? { dir: direction } : null;
  return <View {...props} {...webOnly} style={[style, { direction }]} />;
}
