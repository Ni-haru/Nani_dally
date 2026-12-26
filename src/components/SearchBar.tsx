import { useTranslation } from 'react-i18next';
import { StyleSheet, TextInput, View } from 'react-native';

import { useLanguage } from '@/hooks/useLanguage';
import { colors, radius, spacing, textStyle, touchTarget } from '@/theme';

import { Icon } from './Icon';
import { IconButton } from './IconButton';

interface SearchBarProps {
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
}

export function SearchBar({ value, onChangeText, placeholder }: SearchBarProps) {
  const { t } = useTranslation();
  const { isRTL } = useLanguage();
  const { fontFamily, fontSize } = textStyle('body', isRTL);
  return (
    <View style={styles.bar}>
      <Icon name="search" size={22} color="dustyRose" />
      <TextInput
        accessibilityLabel={placeholder}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textSecondary}
        selectionColor={colors.dustyRose}
        maxFontSizeMultiplier={1.4}
        returnKeyType="search"
        style={[styles.input, { fontFamily, fontSize, textAlign: 'start' }]}
      />
      {value ? (
        <IconButton icon="x" label={t('common.clear')} onPress={() => onChangeText('')} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    minHeight: touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingStart: spacing.lg,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.beige,
    backgroundColor: colors.white,
  },
  input: { flex: 1, minWidth: 0, minHeight: touchTarget, color: colors.brown },
});
