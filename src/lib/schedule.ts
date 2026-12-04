import type { DoseLog, Medicine } from './types';

const pad = (n: number) => String(n).padStart(2, '0');

/** Accepts "8", "8:05", "0805" or "20:30" and returns "HH:MM", or null if invalid. */
export function parseTime(input: string): string | null {
  const match = input.trim().match(/^(\d{1,2})(?:[:：]?(\d{2}))?$/);
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2] ?? 0);
  if (hour > 23 || minute > 59) return null;
  return `${pad(hour)}:${pad(minute)}`;
}

export function dateKey(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function doseKey(date: Date, medicineId: string, time: string): string {
  return `${dateKey(date)}|${medicineId}|${time}`;
}

export function minutesOfDay(time: string): number {
  const [hour, minute] = time.split(':').map(Number);
  return hour * 60 + minute;
}

export interface Dose {
  key: string;
  medicine: Medicine;
  time: string;
  status: 'taken' | 'due' | 'upcoming';
}

export function dosesForDay(medicines: Medicine[], log: DoseLog, now: Date): Dose[] {
  const current = now.getHours() * 60 + now.getMinutes();
  return medicines
    .flatMap((medicine) =>
      medicine.times.map((time): Dose => {
        const key = doseKey(now, medicine.id, time);
        const status = log[key] ? 'taken' : minutesOfDay(time) <= current ? 'due' : 'upcoming';
        return { key, medicine, time, status };
      }),
    )
    .sort((a, b) => a.time.localeCompare(b.time) || a.medicine.name.localeCompare(b.medicine.name));
}

/** Drops entries older than `days` so the log does not grow forever. */
export function pruneLog(log: DoseLog, now: Date, days = 30): DoseLog {
  const cutoff = new Date(now);
  cutoff.setDate(cutoff.getDate() - days);
  const oldest = dateKey(cutoff);
  return Object.fromEntries(Object.entries(log).filter(([key]) => key.slice(0, 10) >= oldest));
}

export const splitTimes = (text: string) => text.split(/[,，、\s]+/).filter(Boolean);

/** Adds or removes one time from the text in the times field. */
export function toggleTime(text: string, time: string): string {
  const entries = splitTimes(text).map((entry) => parseTime(entry) ?? entry);
  const next = entries.includes(time) ? entries.filter((entry) => entry !== time) : [...entries, time].sort();
  return next.join(', ');
}
