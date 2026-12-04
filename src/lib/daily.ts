// Water cups and clinic visits.
import { dateKey } from './schedule';

export interface Appointment {
  id: string;
  /** "YYYY-MM-DD" */
  date: string;
  title: string;
}

/** Cups drunk, keyed by "YYYY-MM-DD". */
export type WaterLog = Record<string, number>;

export const WATER_GOAL = 8;

export function addWater(water: WaterLog, now: Date, change: number): WaterLog {
  const key = dateKey(now);
  return { ...water, [key]: Math.max(0, Math.min(20, (water[key] ?? 0) + change)) };
}

/** Accepts "12/20" (the next such day) or "2027-1-5" and returns "YYYY-MM-DD", or null. */
export function parseDate(input: string, now: Date): string | null {
  const match = input.trim().match(/^(?:(\d{4})[-/])?(\d{1,2})[-/](\d{1,2})$/);
  if (!match) return null;
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  let date = new Date(match[1] ? Number(match[1]) : now.getFullYear(), month, day);
  if (date.getMonth() !== month || date.getDate() !== day) return null;
  if (!match[1] && dateKey(date) < dateKey(now)) date = new Date(now.getFullYear() + 1, month, day);
  return dateKey(date);
}

export function daysFromNow(now: Date, days: number): string {
  return dateKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() + days));
}

export function daysUntil(date: string, now: Date): number {
  const [y, m, d] = date.split('-').map(Number);
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((Date.UTC(y, m - 1, d) - today) / 86_400_000);
}

export const upcoming = (appointments: Appointment[], now: Date) =>
  appointments.filter((a) => daysUntil(a.date, now) >= 0).sort((a, b) => a.date.localeCompare(b.date));

export function countdown(date: string, now: Date): string {
  const days = daysUntil(date, now);
  if (days === 0) return '就是今天！';
  if (days === 1) return '明天';
  return days > 0 ? `還有 ${days} 天` : '已過期';
}
