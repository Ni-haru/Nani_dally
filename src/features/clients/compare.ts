import { roundQuantity } from '@/utils/numbers';

import type { Measurement, MeasurementSession } from './types';

export interface ComparedMeasurement {
  key: string;
  item: Measurement;
  from: number | null;
  to: number | null;
  /** `null` when one of the two sessions did not take this measurement. */
  change: number | null;
}

const keyOf = (item: Measurement) => item.standardType ?? item.customTypeId ?? '';

export function compareSessions(
  before: Pick<MeasurementSession, 'measurements'>,
  after: Pick<MeasurementSession, 'measurements'>,
): ComparedMeasurement[] {
  const first = new Map(before.measurements.map((item) => [keyOf(item), item]));
  const second = new Map(after.measurements.map((item) => [keyOf(item), item]));
  return [...new Map([...first, ...second])].map(([key, item]) => {
    const from = first.get(key)?.value ?? null;
    const to = second.get(key)?.value ?? null;
    return {
      key,
      item,
      from,
      to,
      change: from === null || to === null ? null : roundQuantity(to - from),
    };
  });
}
