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

const dayNumber = (key: string) => {
  const [y, m, d] = key.split('-').map(Number);
  return Date.UTC(y, m - 1, d) / 86_400_000;
};

export const hasEnded = (m: Medicine, date: Date) => !!m.endDate && dateKey(date) > m.endDate;

/** Whether the medicine has scheduled doses on this date. */
export function isDueOn(m: Medicine, date: Date): boolean {
  const key = dateKey(date);
  if (m.asNeeded || hasEnded(m, date) || (m.startDate && key < m.startDate)) return false;
  if (m.weekdays?.length && !m.weekdays.includes(date.getDay())) return false;
  if (m.everyDays && m.everyDays > 1 && m.startDate) return (dayNumber(key) - dayNumber(m.startDate)) % m.everyDays === 0;
  return true;
}

/** The order weekdays are listed in: Monday first, as on Taiwanese calendars. */
export const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];

const shortDate = (key: string) => key.slice(5).split('-').map(Number).join('/');

/** Which days a medicine is taken, in words. */
export function describeSchedule(m: Medicine, now: Date): string {
  if (m.asNeeded) return '需要時才吃';
  if (hasEnded(m, now)) return `已於 ${shortDate(m.endDate!)} 結束`;
  const days = m.weekdays?.length
    ? `每週${WEEK_ORDER.filter((d) => m.weekdays!.includes(d)).map((d) => WEEKDAYS[d]).join('、')}`
    : m.everyDays && m.everyDays > 1 ? `每 ${m.everyDays} 天` : '每天';
  return [
    days,
    m.startDate && m.startDate > dateKey(now) ? `${shortDate(m.startDate)} 開始` : '',
    m.endDate ? `吃到 ${shortDate(m.endDate)}` : '',
  ].filter(Boolean).join('，');
}

/** Times an as-needed medicine was recorded on this date, earliest first. */
export function takenAsNeeded(medicineId: string, log: DoseLog, now: Date): { key: string; time: string }[] {
  const prefix = `${dateKey(now)}|${medicineId}|`;
  return Object.keys(log).filter((key) => key.startsWith(prefix)).sort().map((key) => ({ key, time: key.slice(prefix.length) }));
}

export const clock = (date: Date) => `${pad(date.getHours())}:${pad(date.getMinutes())}`;

export interface Dose {
  key: string;
  medicine: Medicine;
  time: string;
  status: 'taken' | 'due' | 'upcoming';
}

export function dosesForDay(medicines: Medicine[], log: DoseLog, now: Date): Dose[] {
  const current = now.getHours() * 60 + now.getMinutes();
  return medicines
    .filter((medicine) => isDueOn(medicine, now))
    .flatMap((medicine) =>
      medicine.times.map((time): Dose => {
        const key = doseKey(now, medicine.id, time);
        const status = log[key] ? 'taken' : minutesOfDay(time) <= current ? 'due' : 'upcoming';
        return { key, medicine, time, status };
      }),
    )
    .sort((a, b) => a.time.localeCompare(b.time) || a.medicine.name.localeCompare(b.medicine.name));
}

/** Doses that share a time, which people usually swallow together. */
export interface DoseGroup {
  time: string;
  doses: Dose[];
  status: Dose['status'];
}

/** Takes doses in time order, as dosesForDay returns them. Different times are never merged. */
export function groupByTime(doses: Dose[]): DoseGroup[] {
  const groups = new Map<string, Dose[]>();
  for (const dose of doses) groups.set(dose.time, [...(groups.get(dose.time) ?? []), dose]);
  return [...groups].map(([time, members]) => ({
    time,
    doses: members,
    status: members.find((d) => d.status !== 'taken')?.status ?? 'taken',
  }));
}

/** The one time to act on now: the earliest missed one, otherwise the next one coming up. */
export const focusGroup = (groups: DoseGroup[]) =>
  groups.find((g) => g.status === 'due') ?? groups.find((g) => g.status === 'upcoming');

const takenAt = (entry: string) => entry.split('#')[0];

/** The doses recorded by the most recent tap, so a wrong tap can be undone. */
export function lastBatch(doses: Dose[], log: DoseLog): Dose[] {
  const taken = doses.filter((d) => d.status === 'taken');
  const latest = taken.map((d) => takenAt(log[d.key])).sort().pop();
  return taken.filter((d) => takenAt(log[d.key]) === latest);
}

export interface ReminderSlot {
  time: string;
  title: string;
  body: string;
}

/** The wording of one reminder covering these medicines. */
export function reminderText(medicines: Medicine[]): { title: string; body: string } {
  return {
    title: medicines.length > 1 ? `該吃藥了 💊（${medicines.length} 種）` : '該吃藥了 💊',
    // Meal timing is listed per medicine, since a group can mix before and after meals.
    body: medicines.map((m) => [m.name, m.dose, m.meal].filter(Boolean).join(' ')).join('、'),
  };
}

/** One reminder for each time on this date, listing every medicine due then. */
export function reminderSlots(medicines: Medicine[], date = new Date()): ReminderSlot[] {
  return groupByTime(dosesForDay(medicines, {}, date))
    .map(({ time, doses }) => ({ time, ...reminderText(doses.map((d) => d.medicine)) }));
}

/** True when doses still to be taken include both before-meal and after-meal medicines. */
export function mixedMeals(doses: Dose[]): boolean {
  const meals = new Set(doses.filter((d) => d.status !== 'taken').map((d) => d.medicine.meal));
  return meals.has('飯前') && meals.has('飯後');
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

export function greeting(now: Date): string {
  const hour = now.getHours();
  if (hour < 5) return '夜深了';
  if (hour < 11) return '早安';
  if (hour < 14) return '午安';
  if (hour < 18) return '下午好';
  return '晚安';
}

const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六'];

export const formatDay = (date: Date) => `${date.getMonth() + 1}月${date.getDate()}日 星期${WEEKDAYS[date.getDay()]}`;

export type Period = '凌晨' | '早上' | '中午' | '下午' | '晚上' | '睡前';

export function periodOf(time: string): Period {
  const hour = Math.floor(minutesOfDay(time) / 60);
  if (hour < 5) return '凌晨';
  if (hour < 11) return '早上';
  if (hour < 14) return '中午';
  if (hour < 17) return '下午';
  if (hour < 21) return '晚上';
  return '睡前';
}

/** One sentence telling the user what to do next. */
export function nextStep(doses: Dose[], now: Date): string {
  if (doses.length === 0) return '';
  const missed = doses.filter((d) => d.status === 'due').length;
  if (missed > 0) return `有 ${missed} 次的藥還沒吃`;
  const next = doses.find((d) => d.status === 'upcoming');
  if (!next) return '今天的藥都吃完了 🎉';
  const wait = minutesOfDay(next.time) - (now.getHours() * 60 + now.getMinutes());
  const hours = Math.floor(wait / 60);
  const left = [hours && `${hours} 小時`, wait % 60 && `${wait % 60} 分鐘`].filter(Boolean).join(' ');
  return `下一次 ${next.time}，還有 ${left}`;
}

export interface DayRecord {
  key: string;
  date: Date;
  taken: number;
}

/** How many doses were marked as taken on each of the last seven days, oldest first. */
export function weekHistory(log: DoseLog, now: Date): DayRecord[] {
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (6 - index));
    const key = dateKey(date);
    return { key, date, taken: Object.keys(log).filter((entry) => entry.startsWith(`${key}|`)).length };
  });
}
