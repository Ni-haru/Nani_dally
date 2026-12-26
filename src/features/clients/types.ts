import type { DayKey } from '@/utils/date';

export interface ClientDraft {
  fullName: string;
  phone: string | null;
  photoPath: string | null;
  notes: string | null;
}

export interface Client extends ClientDraft {
  id: string;
  createdAt: string;
}

export const standardMeasurements = [
  'shoulder',
  'bust',
  'waist',
  'hips',
  'height',
  'arm_length',
  'garment_length',
] as const;

export type StandardMeasurement = (typeof standardMeasurements)[number];

export interface CustomMeasurementType {
  id: string;
  name: string;
  unit: string;
}

export interface MeasurementDraft {
  standardType: StandardMeasurement | null;
  customTypeId: string | null;
  value: number;
  unit: string;
  notes: string | null;
}

export interface Measurement extends MeasurementDraft {
  customName: string | null;
}

export interface MeasurementSessionDraft {
  clientId: string;
  measuredOn: DayKey;
  notes: string | null;
  measurements: MeasurementDraft[];
}

export interface MeasurementSession extends Omit<MeasurementSessionDraft, 'measurements'> {
  id: string;
  measurements: Measurement[];
}
