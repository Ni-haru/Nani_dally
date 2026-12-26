import type { TextStyle } from 'react-native';

export type TextVariant = 'display' | 'title' | 'heading' | 'body' | 'label' | 'caption' | 'amount';

type Script = 'latin' | 'arabic';
type Role = 'title' | 'regular' | 'medium' | 'bold';

/** Font names as registered in `useAppFonts`. Each script has its own pair. */
export const fontFamilies: Record<Script, Record<Role, string>> = {
  latin: {
    title: 'PlayfairDisplay_600SemiBold',
    regular: 'DMSans_400Regular',
    medium: 'DMSans_500Medium',
    bold: 'DMSans_700Bold',
  },
  arabic: {
    title: 'ElMessiri_600SemiBold',
    regular: 'Tajawal_400Regular',
    medium: 'Tajawal_500Medium',
    bold: 'Tajawal_700Bold',
  },
};

const variants: Record<TextVariant, { role: Role; size: number }> = {
  display: { role: 'title', size: 30 },
  title: { role: 'title', size: 24 },
  heading: { role: 'bold', size: 19 },
  body: { role: 'regular', size: 17 },
  label: { role: 'medium', size: 17 },
  caption: { role: 'regular', size: 15 },
  amount: { role: 'bold', size: 34 },
};

/** Arabic letters need more vertical room, or their dots and tails are cut off. */
const lineHeightRatio: Record<Script, number> = { latin: 1.35, arabic: 1.6 };

export function textStyle(variant: TextVariant, isRTL: boolean): TextStyle {
  const script: Script = isRTL ? 'arabic' : 'latin';
  const { role, size } = variants[variant];
  return {
    fontFamily: fontFamilies[script][role],
    fontSize: size,
    lineHeight: Math.round(size * lineHeightRatio[script]),
  };
}
