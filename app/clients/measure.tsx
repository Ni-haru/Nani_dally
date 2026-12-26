import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native';

import { useApp } from '@/components/AppProvider';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { DataScreen } from '@/components/DataScreen';
import { DateField } from '@/components/DateField';
import { DeleteButton } from '@/components/DeleteButton';
import { SaveButton } from '@/components/form';
import { QuantityField } from '@/components/QuantityField';
import { Sheet } from '@/components/Sheet';
import { TextField } from '@/components/TextField';
import {
  standardMeasurements,
  type CustomMeasurementType,
  type MeasurementDraft,
  type MeasurementSession,
} from '@/features/clients/types';
import { useAction } from '@/hooks/useAction';
import { useFormat } from '@/hooks/useFormat';
import { spacing } from '@/theme';
import { toDayKey } from '@/utils/date';

/** One line of the form. Lines left empty are simply not saved. */
interface Line {
  key: string;
  customType: CustomMeasurementType | null;
  value: number | null;
  notes: string;
}

export default function MeasureScreen() {
  const { t } = useTranslation();
  const { services } = useApp();
  const { clientId, sessionId } = useLocalSearchParams<{ clientId: string; sessionId?: string }>();
  const load = useCallback(async () => {
    const [session, customTypes] = await Promise.all([
      sessionId ? services.measurements.get(sessionId) : null,
      services.measurements.listCustomTypes(),
    ]);
    return sessionId && !session ? null : { session, customTypes };
  }, [services, sessionId]);
  return (
    <DataScreen title={sessionId ? t('measurements.edit') : t('measurements.add')} load={load}>
      {(data) => <MeasureForm clientId={clientId} {...data} />}
    </DataScreen>
  );
}

interface MeasureFormProps {
  clientId: string;
  session: MeasurementSession | null;
  customTypes: CustomMeasurementType[];
}

function MeasureForm({ clientId, session, customTypes }: MeasureFormProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const format = useFormat();
  const { services } = useApp();
  const { run, busy } = useAction();
  const [measuredOn, setMeasuredOn] = useState(session?.measuredOn ?? toDayKey(new Date()));
  const [notes, setNotes] = useState(session?.notes ?? '');
  const [error, setError] = useState<string>();
  const [adding, setAdding] = useState(false);
  const [lines, setLines] = useState<Line[]>(() => {
    const saved = (key: string) =>
      session?.measurements.find((item) => (item.standardType ?? item.customTypeId) === key);
    const line = (key: string, customType: CustomMeasurementType | null): Line => ({
      key,
      customType,
      value: saved(key)?.value ?? null,
      notes: saved(key)?.notes ?? '',
    });
    return [
      ...standardMeasurements.map((type) => line(type, null)),
      ...customTypes.map((type) => line(type.id, type)),
    ];
  });

  const change = (key: string, changes: Partial<Line>) =>
    setLines((current) =>
      current.map((line) => (line.key === key ? { ...line, ...changes } : line)),
    );
  const invalid = (line: Line) =>
    line.value !== null && (Number.isNaN(line.value) || line.value <= 0);

  const save = async () => {
    if (lines.some(invalid)) {
      setError(t('validation.number'));
      return;
    }
    const measurements = lines.flatMap(({ key, customType, value, notes: note }) => {
      if (value === null) return [];
      const draft: MeasurementDraft = {
        standardType: standardMeasurements.find((type) => type === key) ?? null,
        customTypeId: customType?.id ?? null,
        value,
        unit: customType?.unit ?? 'cm',
        notes: note.trim() || null,
      };
      return [draft];
    });
    if (measurements.length === 0) {
      setError(t('validation.oneMeasurement'));
      return;
    }
    const draft = { clientId, measuredOn, notes: notes.trim() || null, measurements };
    const saved = await run(
      () =>
        session
          ? services.measurements.update(session.id, draft)
          : services.measurements.create(draft),
      t('common.saved'),
    );
    if (saved) router.back();
  };

  return (
    <>
      <DateField label={t('common.date')} value={measuredOn} onChange={setMeasuredOn} />
      {lines.map((line) => {
        const standard = standardMeasurements.find((type) => type === line.key);
        const unit = line.customType?.unit ?? 'cm';
        return (
          <Card key={line.key} style={styles.line}>
            <QuantityField
              label={format.measurement({
                standardType: standard ?? null,
                customName: line.customType?.name ?? null,
              })}
              value={line.value}
              onChange={(value) => {
                setError(undefined);
                change(line.key, { value });
              }}
              error={error && invalid(line) ? t('validation.number') : undefined}
              footer={<AppText style={styles.unit}>{format.unit(unit)}</AppText>}
            />
            {line.customType ? (
              <TextField
                label={t('common.notes')}
                value={line.notes}
                onChange={(text) => change(line.key, { notes: text })}
              />
            ) : null}
          </Card>
        );
      })}
      <Button
        icon="plus"
        variant="secondary"
        label={t('measurements.addCustom')}
        onPress={() => setAdding(true)}
      />
      <TextField label={t('common.notes')} value={notes} onChange={setNotes} multiline />
      {error ? (
        <AppText color="burgundy" accessibilityRole="alert">
          {error}
        </AppText>
      ) : null}
      <SaveButton busy={busy} submit={() => void save()} />
      {session ? (
        <DeleteButton
          label={t('measurements.delete')}
          message={t('measurements.deleteText')}
          onDelete={() => services.measurements.remove(session.id)}
          onDeleted={() => router.back()}
        />
      ) : null}
      <NewTypeSheet
        visible={adding}
        onClose={() => setAdding(false)}
        onCreated={(type) =>
          setLines((current) => [
            ...current,
            { key: type.id, customType: type, value: null, notes: '' },
          ])
        }
      />
    </>
  );
}

interface NewTypeSheetProps {
  visible: boolean;
  onClose: () => void;
  onCreated: (type: CustomMeasurementType) => void;
}

function NewTypeSheet({ visible, onClose, onCreated }: NewTypeSheetProps) {
  const { t } = useTranslation();
  const { services } = useApp();
  const { run, busy } = useAction();
  const [name, setName] = useState('');
  const [unit, setUnit] = useState('');
  const save = async () => {
    const created = await run(async () =>
      onCreated(await services.measurements.createCustomType(name, unit.trim() || 'cm')),
    );
    if (!created) return;
    setName('');
    setUnit('');
    onClose();
  };
  return (
    <Sheet visible={visible} title={t('measurements.addCustom')} onClose={onClose}>
      <TextField label={t('measurements.name')} value={name} onChange={setName} />
      <TextField
        label={t('measurements.unit')}
        placeholder={t('measurements.cm')}
        value={unit}
        onChange={setUnit}
      />
      <Button
        label={t('common.save')}
        busy={busy}
        disabled={!name.trim()}
        onPress={() => void save()}
      />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  line: { gap: spacing.md },
  unit: { paddingHorizontal: spacing.lg },
});
