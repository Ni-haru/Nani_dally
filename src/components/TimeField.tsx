import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { spacing } from '@/theme';

import { AppText } from './AppText';
import { Button } from './Button';
import { IconButton } from './IconButton';
import { PickerBox } from './PickerBox';
import { Sheet } from './Sheet';

interface TimeFieldProps {
  label: string;
  /** "HH:MM", 24 hours. */
  value: string;
  onChange: (value: string) => void;
}

const pad = (value: number) => String(value).padStart(2, '0');

export function TimeField({ label, value, onChange }: TimeFieldProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [hours, minutes] = value.split(':').map(Number);
  const change = (hourStep: number, minuteStep: number) => {
    const nextMinutes = minuteStep
      ? (Math.floor(minutes / 5) * 5 + minuteStep * 5 + 60) % 60
      : minutes;
    onChange(`${pad((hours + hourStep + 24) % 24)}:${pad(nextMinutes)}`);
  };

  return (
    <>
      <PickerBox icon="clock" label={label} text={value} onPress={() => setOpen(true)} />
      <Sheet visible={open} title={label} onClose={() => setOpen(false)}>
        {/* A clock reads hours:minutes from left to right in every language. */}
        <View style={styles.clock}>
          <Wheel
            value={pad(hours)}
            name={t('common.hours')}
            onUp={() => change(1, 0)}
            onDown={() => change(-1, 0)}
          />
          <AppText variant="amount">:</AppText>
          <Wheel
            value={pad(minutes)}
            name={t('common.minutes')}
            onUp={() => change(0, 1)}
            onDown={() => change(0, -1)}
          />
        </View>
        <Button label={t('common.done')} onPress={() => setOpen(false)} />
      </Sheet>
    </>
  );
}

interface WheelProps {
  value: string;
  name: string;
  onUp: () => void;
  onDown: () => void;
}

function Wheel({ value, name, onUp, onDown }: WheelProps) {
  return (
    <View style={styles.wheel}>
      <IconButton icon="chevron-up" label={`${name} +`} onPress={onUp} />
      <AppText variant="amount" align="center">
        {value}
      </AppText>
      <IconButton icon="chevron-down" label={`${name} -`} onPress={onDown} />
      <AppText variant="caption" align="center">
        {name}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  clock: {
    direction: 'ltr',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.lg,
  },
  wheel: { alignItems: 'center' },
});
