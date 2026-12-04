// Health records the user types in. The app stores and shows them but does not interpret them.

export type MeasurementKind = 'bp' | 'sugar' | 'weight';

export interface Measurement {
  id: string;
  kind: MeasurementKind;
  /** ISO timestamp. */
  at: string;
  /** Systolic pressure, blood sugar or weight. */
  value: number;
  /** Diastolic pressure. */
  value2?: number;
  pulse?: number;
}

export interface Profile {
  name: string;
  birthYear: string;
  bloodType: string;
  allergies: string;
  conditions: string;
  contactName: string;
  contactPhone: string;
}

export const EMPTY_PROFILE: Profile = {
  name: '', birthYear: '', bloodType: '', allergies: '', conditions: '', contactName: '', contactPhone: '',
};

export const KINDS: Record<MeasurementKind, { label: string; unit: string; first: string; range: [number, number] }> = {
  bp: { label: '血壓', unit: 'mmHg', first: '收縮壓（高壓）', range: [50, 260] },
  sugar: { label: '血糖', unit: 'mg/dL', first: '血糖值', range: [20, 600] },
  weight: { label: '體重', unit: '公斤', first: '體重', range: [20, 300] },
};

const within = (value: number, [low, high]: [number, number]) => Number.isFinite(value) && value >= low && value <= high;

/** Rejects obvious typing mistakes. Returns a message in place of a record when the input is wrong. */
export function readMeasurement(
  kind: MeasurementKind,
  input: { value: string; value2: string; pulse: string },
  now: Date,
): Measurement | string {
  const number = (text: string) => (text.trim() ? Number(text.trim()) : NaN);
  const record: Measurement = { id: `${now.getTime()}`, kind, at: now.toISOString(), value: number(input.value) };
  if (!within(record.value, KINDS[kind].range)) return `請確認${KINDS[kind].first}的數字。`;
  if (kind === 'bp') {
    record.value2 = number(input.value2);
    if (!within(record.value2, [30, 160]) || record.value2 >= record.value) return '請確認舒張壓（低壓）的數字。';
    if (input.pulse.trim()) {
      record.pulse = number(input.pulse);
      if (!within(record.pulse, [30, 220])) return '請確認脈搏的數字。';
    }
  }
  return record;
}

export function describeMeasurement(m: Measurement): string {
  const value = m.kind === 'bp' ? `${m.value}/${m.value2}` : `${m.value}`;
  return `${value} ${KINDS[m.kind].unit}${m.pulse ? `，脈搏 ${m.pulse}` : ''}`;
}
