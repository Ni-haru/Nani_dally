import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { PIN_LENGTH } from '@/services/lockService';
import { colors, radius, spacing } from '@/theme';

import { AppText } from './AppText';
import { Icon } from './Icon';

interface PinPadProps {
  /** Called with the full PIN. The pad empties itself for the next try. */
  onComplete: (pin: string) => void;
  disabled?: boolean;
}

const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'delete'];

export function PinPad({ onComplete, disabled = false }: PinPadProps) {
  const { t } = useTranslation();
  const [pin, setPin] = useState('');

  const press = (key: string) => {
    if (key === 'delete') {
      setPin(pin.slice(0, -1));
      return;
    }
    const next = pin + key;
    if (next.length < PIN_LENGTH) {
      setPin(next);
      return;
    }
    setPin('');
    onComplete(next);
  };

  return (
    <View style={styles.pad}>
      <View
        accessible
        accessibilityLabel={t('lock.entered', { number: pin.length })}
        style={styles.dots}
      >
        {Array.from({ length: PIN_LENGTH }, (_, index) => (
          <View key={index} style={[styles.dot, index < pin.length && styles.filled]} />
        ))}
      </View>
      <View style={styles.keys}>
        {keys.map((key) =>
          key ? (
            <Pressable
              key={key}
              accessibilityRole="button"
              accessibilityLabel={key === 'delete' ? t('lock.erase') : key}
              disabled={disabled}
              onPress={() => press(key)}
              style={({ pressed }) => [
                styles.key,
                pressed && styles.pressed,
                disabled && styles.disabled,
              ]}
            >
              {key === 'delete' ? (
                <Icon name="delete" size={28} />
              ) : (
                <AppText variant="amount" color="burgundy">
                  {key}
                </AppText>
              )}
            </Pressable>
          ) : (
            <View key="gap" style={styles.gap} />
          ),
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Phone keypads read left to right in Arabic too.
  pad: { alignItems: 'center', gap: spacing.xl, direction: 'ltr' },
  dots: { flexDirection: 'row', gap: spacing.lg },
  dot: {
    width: 20,
    height: 20,
    borderRadius: radius.pill,
    borderWidth: 2,
    borderColor: colors.burgundy,
  },
  filled: { backgroundColor: colors.burgundy },
  keys: { width: 276, flexDirection: 'row', flexWrap: 'wrap', gap: spacing.lg },
  key: {
    width: 80,
    height: 72,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.beige,
    backgroundColor: colors.white,
  },
  gap: { width: 80, height: 72 },
  pressed: { backgroundColor: colors.beige },
  disabled: { opacity: 0.4 },
});
