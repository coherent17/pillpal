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

export const MEALS = ['飯前', '飯後', '隨餐'] as const;

export type Meal = (typeof MEALS)[number];

export interface Medicine {
  id: string;
  name: string;
  dose: string;
  /** Reminder times on the days it is due, 24-hour "HH:MM". Empty when only taken as needed. */
  times: string[];
  /** Days of the week it is due, 0 for Sunday. Left empty for any day. */
  weekdays?: number[];
  /** Due every this many days, counting from startDate. */
  everyDays?: number;
  /** First and last day to take it, "YYYY-MM-DD". */
  startDate?: string;
  endDate?: string;
  /** No fixed times; recorded whenever it is taken. */
  asNeeded?: boolean;
  color: PillColor;
  shape: PillShape;
  photoUri?: string;
  notes: string;
  meal?: Meal;
  /** Pills remaining. Left empty when the user does not want to track it. */
  stock?: number;
  /** Pills used each time; defaults to 1. */
  perDose?: number;
}

/** Keys come from doseKey(); values are ISO timestamps of when the dose was taken. */
export type DoseLog = Record<string, string>;
