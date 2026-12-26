import { useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { useApp } from '@/components/AppProvider';
import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { DataScreen } from '@/components/DataScreen';
import { SelectField } from '@/components/SelectField';
import { compareSessions } from '@/features/clients/compare';
import type { MeasurementSession } from '@/features/clients/types';
import { useFormat } from '@/hooks/useFormat';
import { colors, spacing } from '@/theme';

export default function CompareScreen() {
  const { t } = useTranslation();
  const { services } = useApp();
  const { clientId } = useLocalSearchParams<{ clientId: string }>();
  const load = useCallback(
    () => services.measurements.listForClient(clientId),
    [services, clientId],
  );
  return (
    <DataScreen title={t('measurements.compare')} load={load}>
      {(sessions) =>
        sessions.length > 1 ? (
          <Comparison sessions={sessions} />
        ) : (
          <AppText>{t('measurements.none')}</AppText>
        )
      }
    </DataScreen>
  );
}

/** `sessions` are newest first. Starts by comparing the last two. */
function Comparison({ sessions }: { sessions: MeasurementSession[] }) {
  const { t } = useTranslation();
  const format = useFormat();
  const [beforeId, setBeforeId] = useState(sessions[1].id);
  const [afterId, setAfterId] = useState(sessions[0].id);
  const before = sessions.find(({ id }) => id === beforeId) ?? sessions[1];
  const after = sessions.find(({ id }) => id === afterId) ?? sessions[0];
  const options = sessions.map((session) => ({
    id: session.id,
    title: format.date(session.measuredOn),
    detail: session.notes,
  }));

  return (
    <>
      <SelectField
        icon="calendar"
        label={t('measurements.before')}
        placeholder={t('common.choose')}
        options={options}
        value={before.id}
        onChange={(id) => id && setBeforeId(id)}
      />
      <SelectField
        icon="calendar"
        label={t('measurements.after')}
        placeholder={t('common.choose')}
        options={options}
        value={after.id}
        onChange={(id) => id && setAfterId(id)}
      />
      <Card>
        <View style={styles.row}>
          <View style={styles.name} />
          {[t('measurements.before'), t('measurements.after'), t('measurements.change')].map(
            (title) => (
              <AppText key={title} variant="caption" align="center" style={styles.cell}>
                {title}
              </AppText>
            ),
          )}
        </View>
        {compareSessions(before, after).map(({ key, item, from, to, change }) => (
          <View key={key} style={[styles.row, styles.line]}>
            <AppText variant="label" style={styles.name}>
              {format.measurement(item)}
            </AppText>
            <AppText align="center" style={styles.cell}>
              {from ?? '–'}
            </AppText>
            <AppText align="center" style={styles.cell}>
              {to ?? '–'}
            </AppText>
            <AppText variant="heading" align="center" color="burgundy" style={styles.cell}>
              {change === null
                ? '–'
                : change === 0
                  ? '='
                  : `\u2066${change > 0 ? '+' : '-'}${Math.abs(change)}\u2069`}
            </AppText>
          </View>
        ))}
      </Card>
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.sm },
  line: { borderTopWidth: 1, borderTopColor: colors.beige },
  name: { flex: 1.4 },
  cell: { flex: 1 },
});
