import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { useFormat } from '@/hooks/useFormat';
import { colors, radius, spacing } from '@/theme';
import { fromRyal, toRyal } from '@/utils/money';
import { moneyToText, parseMoney, parseQuantity } from '@/utils/numbers';

import { useApp } from './AppProvider';
import { AppText } from './AppText';
import { NumberField, type NumberFieldProps } from './NumberField';

/**
 * An amount, typed in MAD or in Moroccan ryal. The value is always in MAD
 * centimes, and the other way of counting is written underneath to check.
 */
export function MoneyField({ hint, ...props }: Omit<NumberFieldProps, 'footer'>) {
  const { t } = useTranslation();
  const { ryal } = useApp();
  const format = useFormat();
  const [typesRyal, setTypesRyal] = useState(false);
  const inRyal = ryal.shown && typesRyal;
  const { value } = props;

  let equivalent: string | null = null;
  if (ryal.shown && value !== null && !Number.isNaN(value)) {
    equivalent = `= ${inRyal ? format.money(value) : format.ryal(value)}`;
  }

  return (
    <NumberField
      // Starts again from the saved value when the way of counting changes.
      key={inRyal ? `ryal-${ryal.rate}` : 'mad'}
      {...props}
      hint={equivalent ?? hint}
      parse={(text) => {
        if (!inRyal) return parseMoney(text);
        const amount = parseQuantity(text);
        return amount === null ? null : fromRyal(amount, ryal.rate);
      }}
      toText={(amount) =>
        inRyal
          ? amount === null || Number.isNaN(amount)
            ? ''
            : String(toRyal(amount, ryal.rate))
          : Number.isNaN(amount)
            ? ''
            : moneyToText(amount)
      }
      footer={
        ryal.shown ? (
          <View style={styles.units} accessibilityRole="radiogroup">
            {[false, true].map((option) => (
              <Pressable
                key={String(option)}
                accessibilityRole="radio"
                accessibilityState={{ checked: option === typesRyal }}
                onPress={() => setTypesRyal(option)}
                style={[styles.unit, option === typesRyal && styles.selected]}
              >
                <AppText
                  variant="caption"
                  align="center"
                  color={option === typesRyal ? 'burgundy' : 'brown'}
                >
                  {option ? t('common.ryal') : t('common.currency')}
                </AppText>
              </Pressable>
            ))}
          </View>
        ) : (
          <View style={[styles.unit, styles.fixed]}>
            <AppText variant="caption">{t('common.currency')}</AppText>
          </View>
        )
      }
    />
  );
}

const styles = StyleSheet.create({
  units: { flexDirection: 'row', gap: spacing.xs, padding: spacing.xs },
  unit: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: radius.md - spacing.xs,
  },
  fixed: { margin: spacing.xs },
  selected: { backgroundColor: colors.beige },
});
