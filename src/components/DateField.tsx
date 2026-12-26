import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { useLanguage } from '@/hooks/useLanguage';
import { translations } from '@/i18n';
import { colors, radius, spacing, touchTarget } from '@/theme';
import { formatFullDate, fromDayKey, monthGrid, toDayKey, type DayKey } from '@/utils/date';

import { AppText } from './AppText';
import { Button } from './Button';
import { Icon } from './Icon';
import { IconButton } from './IconButton';
import { Sheet } from './Sheet';

interface DateFieldProps {
  label: string;
  value: DayKey;
  onChange: (value: DayKey) => void;
}

/**
 * Our own calendar, because the phone's date picker follows the phone's
 * language and would show French or English inside a Darija screen.
 */
export function DateField({ label, value, onChange }: DateFieldProps) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const [open, setOpen] = useState(false);
  const [shown, setShown] = useState(() => fromDayKey(value));
  const { months, weekdaysShort } = translations[language].dates;
  const today = toDayKey(new Date());

  const openCalendar = () => {
    setShown(fromDayKey(value));
    setOpen(true);
  };
  const moveMonth = (step: number) =>
    setShown(new Date(shown.getFullYear(), shown.getMonth() + step, 1));
  const choose = (day: DayKey) => {
    onChange(day);
    setOpen(false);
  };

  return (
    <View style={styles.field}>
      <AppText variant="label">{label}</AppText>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}, ${formatFullDate(fromDayKey(value), language)}`}
        onPress={openCalendar}
        style={({ pressed }) => [styles.input, pressed && styles.pressed]}
      >
        <Icon name="calendar" size={22} color="dustyRose" />
        <AppText style={styles.value}>{formatFullDate(fromDayKey(value), language)}</AppText>
      </Pressable>

      <Sheet visible={open} title={t('common.chooseDate')} onClose={() => setOpen(false)}>
        <View style={styles.row}>
          <IconButton icon="back" label={t('common.previousMonth')} onPress={() => moveMonth(-1)} />
          <AppText variant="heading" align="center" style={styles.month}>
            {months[shown.getMonth()]} {shown.getFullYear()}
          </AppText>
          <IconButton icon="forward" label={t('common.nextMonth')} onPress={() => moveMonth(1)} />
        </View>
        <View style={styles.row}>
          {[1, 2, 3, 4, 5, 6, 0].map((weekday) => (
            <AppText
              key={weekday}
              variant="caption"
              color="textSecondary"
              align="center"
              style={styles.cell}
            >
              {weekdaysShort[weekday]}
            </AppText>
          ))}
        </View>
        {monthGrid(shown.getFullYear(), shown.getMonth()).map((week, index) => (
          <View key={index} style={styles.row}>
            {week.map((date, column) => {
              if (!date) return <View key={column} style={styles.cell} />;
              const key = toDayKey(date);
              const selected = key === value;
              return (
                <Pressable
                  key={column}
                  accessibilityRole="button"
                  accessibilityLabel={formatFullDate(date, language)}
                  accessibilityState={{ selected }}
                  onPress={() => choose(key)}
                  style={[
                    styles.cell,
                    styles.day,
                    key === today && styles.today,
                    selected && styles.selected,
                  ]}
                >
                  <AppText variant="label" align="center" color={selected ? 'white' : 'brown'}>
                    {date.getDate()}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        ))}
        <Button label={t('common.today')} variant="secondary" onPress={() => choose(today)} />
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: spacing.sm },
  input: {
    minHeight: touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderWidth: 1.5,
    borderColor: colors.beige,
    borderRadius: radius.md,
    backgroundColor: colors.white,
    paddingHorizontal: spacing.lg,
  },
  pressed: { borderColor: colors.dustyRose },
  value: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
  month: { flex: 1 },
  cell: { flex: 1 },
  day: {
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  today: { borderColor: colors.dustyRose },
  selected: { backgroundColor: colors.burgundy, borderColor: colors.burgundy },
});
