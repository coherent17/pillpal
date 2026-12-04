export const PILL_COLORS = {
  White: '#ffffff',
  Yellow: '#f5d328',
  Orange: '#f28c28',
  Pink: '#f4a6c0',
  Red: '#c62828',
  Blue: '#1e6fd9',
  Green: '#2e8b57',
  Purple: '#7b4bb7',
  Brown: '#8d5a3b',
  Gray: '#9e9e9e',
  Other: '#d7ccc8',
} as const;

export type PillColor = keyof typeof PILL_COLORS;

export const PILL_SHAPES = ['Round', 'Oval', 'Capsule', 'Square', 'Other'] as const;

export type PillShape = (typeof PILL_SHAPES)[number];

export interface Medicine {
  id: string;
  name: string;
  dose: string;
  /** Daily reminder times, 24-hour "HH:MM". */
  times: string[];
  color: PillColor;
  shape: PillShape;
  photoUri?: string;
  notes: string;
}

/** Keys come from doseKey(); values are ISO timestamps of when the dose was taken. */
export type DoseLog = Record<string, string>;
