import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { useLanguage } from '@/hooks/useLanguage';
import { translations } from '@/i18n';
import { spacing } from '@/theme';
import {
  formatShortDate,
  fromDayKey,
  periodRange,
  toDayKey,
  type DayRange,
  type PeriodKind,
} from '@/utils/date';

import { AppText } from './AppText';
import { Chips } from './Chips';
import { DateField } from './DateField';
import { IconButton } from './IconButton';

export interface Period extends DayRange {
  kind: PeriodKind;
}

/** Starts on this month. */
export const usePeriod = () =>
  useState<Period>(() => ({ kind: 'month', ...periodRange('month', new Date()) }));

interface PeriodPickerProps {
  value: Period;
  onChange: (period: Period) => void;
}

export function PeriodPicker({ value, onChange }: PeriodPickerProps) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const { kind, from, to } = value;

  const choose = (next: PeriodKind) =>
    onChange(
      next === 'custom'
        ? { ...value, kind: next }
        : { kind: next, ...periodRange(next, new Date()) },
    );
  const move = (step: -1 | 1) => {
    if (kind === 'custom') return;
    // One day before the start, or after the end, is inside the next period.
    const edge = fromDayKey(step === 1 ? to : from);
    const inside = new Date(edge.getFullYear(), edge.getMonth(), edge.getDate() + step);
    onChange({ kind, ...periodRange(kind, inside) });
  };

  const start = fromDayKey(from);
  let name = `${formatShortDate(from, language)} - ${formatShortDate(to, language)}`;
  if (kind === 'day') {
    name = from === toDayKey(new Date()) ? t('common.today') : formatShortDate(from, language);
  } else if (kind === 'month') {
    name = `${translations[language].dates.months[start.getMonth()]} ${start.getFullYear()}`;
  }

  return (
    <View style={styles.picker}>
      <Chips
        label={t('periods.label')}
        value={kind}
        onChange={choose}
        options={[
          { value: 'day', label: t('periods.day') },
          { value: 'week', label: t('periods.week') },
          { value: 'month', label: t('periods.month') },
          { value: 'custom', label: t('periods.custom') },
        ]}
      />
      {kind === 'custom' ? (
        <View style={styles.dates}>
          <DateField
            label={t('periods.from')}
            value={from}
            onChange={(day) => onChange({ kind, from: day, to: day > to ? day : to })}
          />
          <DateField
            label={t('periods.to')}
            value={to}
            onChange={(day) => onChange({ kind, from: day < from ? day : from, to: day })}
          />
        </View>
      ) : (
        <View style={styles.move}>
          <IconButton icon="back" label={t('periods.previous')} onPress={() => move(-1)} />
          <AppText variant="heading" align="center" style={styles.name}>
            {name}
          </AppText>
          <IconButton icon="forward" label={t('periods.next')} onPress={() => move(1)} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  picker: { gap: spacing.sm },
  dates: { gap: spacing.md },
  move: { flexDirection: 'row', alignItems: 'center' },
  name: { flex: 1 },
});
