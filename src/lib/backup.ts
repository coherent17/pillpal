import { EMPTY_PROFILE, KINDS, type Measurement, type Profile } from './health';
import { parseTime } from './schedule';
import type { Data } from './storage';
import { MEALS, PILL_COLORS, PILL_SHAPES, type Medicine } from './types';

export function serializeBackup(data: Data): string {
  return JSON.stringify({ app: 'pillpal', version: 1, ...data });
}

const isText = (value: unknown): value is string => typeof value === 'string';
const isDate = (value: unknown): value is string => isText(value) && /^\d{4}-\d{2}-\d{2}$/.test(value);
const isCount = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value) && value >= 0;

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
  return {
    id, name, dose, times, color, shape, notes,
    ...(portable ? { photoUri } : {}),
    ...(MEALS.includes(raw.meal) ? { meal: raw.meal } : {}),
    ...(Array.isArray(raw.weekdays) && raw.weekdays.length && raw.weekdays.every((d: unknown) => [0, 1, 2, 3, 4, 5, 6].includes(d as number)) ? { weekdays: raw.weekdays } : {}),
    ...(Number.isInteger(raw.everyDays) && raw.everyDays > 1 && raw.everyDays <= 365 ? { everyDays: raw.everyDays } : {}),
    ...(isDate(raw.startDate) ? { startDate: raw.startDate } : {}),
    ...(isDate(raw.endDate) ? { endDate: raw.endDate } : {}),
    ...(raw.asNeeded === true ? { asNeeded: true } : {}),
    ...(isCount(raw.stock) ? { stock: raw.stock } : {}),
    ...(isCount(raw.perDose) && raw.perDose > 0 ? { perDose: raw.perDose } : {}),
  };
}

const isMeasurement = (m: any): m is Measurement =>
  isText(m?.id) && isText(m.at) && Object.keys(KINDS).includes(m.kind) && isCount(m.value) &&
  (m.value2 === undefined || isCount(m.value2)) && (m.pulse === undefined || isCount(m.pulse));

function toProfile(raw: any): Profile {
  const profile = { ...EMPTY_PROFILE };
  for (const key of Object.keys(profile) as (keyof Profile)[]) if (isText(raw?.[key])) profile[key] = raw[key];
  return profile;
}

const isAppointment = (a: any) => isText(a?.id) && isText(a.title) && isDate(a.date);

/** A medicine from the phone's own storage with missing or broken fields mended, or nothing if it cannot be used. */
function repairMedicine(raw: any): Medicine[] {
  if (!isText(raw?.id) || !isText(raw.name)) return [];
  const times = Array.isArray(raw.times) ? [...new Set(raw.times.filter(isText).map(parseTime).filter(isText))] : [];
  try {
    return [toMedicine({
      ...raw,
      dose: isText(raw.dose) ? raw.dose : '',
      notes: isText(raw.notes) ? raw.notes : '',
      times,
      color: Object.keys(PILL_COLORS).includes(raw.color) ? raw.color : 'Other',
      shape: PILL_SHAPES.includes(raw.shape) ? raw.shape : 'Other',
    })];
  } catch {
    return [];
  }
}

/**
 * Rebuilds saved data into the shape the app expects. A backup file is checked strictly, so a wrong
 * file can never replace good data; data already on the phone is repaired instead, so one bad entry
 * cannot stop the app from opening.
 */
export function cleanData(raw: any, strict: boolean): Data {
  const list = (value: unknown): any[] => (Array.isArray(value) ? value : []);
  const log = Object.entries(raw?.log ?? {}).filter((entry): entry is [string, string] => isText(entry[1]));
  return {
    medicines: strict ? list(raw?.medicines).map(toMedicine) : list(raw?.medicines).flatMap(repairMedicine),
    log: Object.fromEntries(log),
    measurements: list(raw?.measurements).filter(isMeasurement),
    profile: toProfile(raw?.profile),
    water: Object.fromEntries(Object.entries(raw?.water ?? {}).filter((entry): entry is [string, number] => isCount(entry[1]))),
    appointments: list(raw?.appointments).filter(isAppointment),
  };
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
  return cleanData(raw, true);
}
