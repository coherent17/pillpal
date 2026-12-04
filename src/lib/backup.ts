import { parseTime } from './schedule';
import type { Data } from './storage';
import { PILL_COLORS, PILL_SHAPES, type Medicine } from './types';

export function serializeBackup(data: Data): string {
  return JSON.stringify({ app: 'pillpal', version: 1, ...data });
}

const isText = (value: unknown): value is string => typeof value === 'string';

function toMedicine(raw: any): Medicine {
  const valid =
    isText(raw?.id) &&
    isText(raw.name) &&
    isText(raw.dose) &&
    isText(raw.notes) &&
    Array.isArray(raw.times) &&
    raw.times.every((time: unknown) => isText(time) && parseTime(time) === time) &&
    Object.keys(PILL_COLORS).includes(raw.color) &&
    PILL_SHAPES.includes(raw.shape);
  if (!valid) throw new Error('備份檔中的藥品資料不完整。');
  const { id, name, dose, times, color, shape, notes, photoUri } = raw;
  // Paths to files on another phone would not work, so only portable pictures are kept.
  const portable = isText(photoUri) && /^(https:|data:image\/)/.test(photoUri);
  return { id, name, dose, times, color, shape, notes, ...(portable ? { photoUri } : {}) };
}

/** Checks a backup file strictly, so a wrong file can never replace good data with garbage. */
export function parseBackup(text: string): Data {
  let raw: any;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new Error('這不是 PillPal 的備份檔。');
  }
  if (raw?.app !== 'pillpal' || !Array.isArray(raw.medicines)) throw new Error('這不是 PillPal 的備份檔。');
  const log = Object.entries(raw.log ?? {}).filter((entry): entry is [string, string] => isText(entry[1]));
  return { medicines: raw.medicines.map(toMedicine), log: Object.fromEntries(log) };
}
