import { Lucide, type LucideIconName } from '@react-native-vector-icons/lucide';

import { useLanguage } from '@/hooks/useLanguage';
import { colors, type ColorName } from '@/theme';

export type IconName = LucideIconName | 'back' | 'forward';

interface IconProps {
  name: IconName;
  size?: number;
  color?: ColorName;
}

/** `back` and `forward` point the right way in both reading directions. */
export function Icon({ name, size = 24, color = 'burgundy' }: IconProps) {
  const { isRTL } = useLanguage();
  let glyph: LucideIconName;
  if (name === 'back') glyph = isRTL ? 'chevron-right' : 'chevron-left';
  else if (name === 'forward') glyph = isRTL ? 'chevron-left' : 'chevron-right';
  else glyph = name;
  return <Lucide name={glyph} size={size} color={colors[color]} />;
}
