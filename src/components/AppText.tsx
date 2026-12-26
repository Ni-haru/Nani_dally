import { Text, type TextProps } from 'react-native';

import { useLanguage } from '@/hooks/useLanguage';
import { colors, textStyle, type ColorName, type TextVariant } from '@/theme';

interface AppTextProps extends TextProps {
  variant?: TextVariant;
  color?: ColorName;
  align?: 'start' | 'center' | 'end';
}

/** All text in the app. Picks the right font for the current script. */
export function AppText({
  variant = 'body',
  color = 'brown',
  align = 'start',
  style,
  ...props
}: AppTextProps) {
  const { isRTL } = useLanguage();
  return (
    <Text
      maxFontSizeMultiplier={1.4}
      {...props}
      style={[textStyle(variant, isRTL), { color: colors[color], textAlign: align }, style]}
    />
  );
}
