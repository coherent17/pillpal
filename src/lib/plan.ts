// Decides which phone notifications to schedule.
import { dateKey, dosesForDay, groupByTime, isDueOn, reminderText } from './schedule';
import type { DoseLog, Medicine } from './types';

export type When =
  | { kind: 'daily' }
  /** weekday: 0 for Sunday. */
  | { kind: 'weekly'; weekday: number }
  | { kind: 'date'; date: string };

export interface Planned {
  when: When;
  time: string;
  title: string;
  body: string;
}

/** How far ahead one-off reminders are scheduled. */
const HORIZON = 30;

export function atTime(date: string, time: string): Date {
  const [y, m, d] = date.split('-').map(Number);
  const [hour, minute] = time.split(':').map(Number);
  return new Date(y, m - 1, d, hour, minute);
}

const timesOf = (medicines: Medicine[]) => [...new Set(medicines.flatMap((m) => m.times))].sort();

/** Intervals and courses with a start or end cannot be expressed as a repeating notification. */
const dated = (m: Medicine) => !!(m.startDate || m.endDate || (m.everyDays && m.everyDays > 1));

/**
 * Repeating reminders never run out, so they are used wherever possible. The others are scheduled
 * one by one, at most `limit` notifications in total (iPhones keep no more than 64).
 */
export function planReminders(medicines: Medicine[], now: Date, limit = 48): Planned[] {
  const scheduled = medicines.filter((m) => !m.asNeeded);
  const regular = scheduled.filter((m) => !dated(m));
  const repeating = timesOf(regular).flatMap((time): Planned[] => {
    const here = regular.filter((m) => m.times.includes(time));
    if (here.every((m) => !m.weekdays?.length)) return [{ when: { kind: 'daily' }, time, ...reminderText(here) }];
    return [0, 1, 2, 3, 4, 5, 6].flatMap((weekday): Planned[] => {
      const due = here.filter((m) => !m.weekdays?.length || m.weekdays.includes(weekday));
      return due.length ? [{ when: { kind: 'weekly', weekday }, time, ...reminderText(due) }] : [];
    });
  });

  const irregular = scheduled.filter(dated);
  const upcoming: Planned[] = [];
  for (let offset = 0; offset < HORIZON; offset++) {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
    const date = dateKey(day);
    const due = irregular.filter((m) => isDueOn(m, day));
    for (const time of timesOf(due)) {
      if (atTime(date, time) > now) upcoming.push({ when: { kind: 'date', date }, time, ...reminderText(due.filter((m) => m.times.includes(time))) });
    }
  }

  const room = Math.max(0, limit - repeating.length - 1);
  const kept = upcoming.slice(0, room);
  const after = dateKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() + HORIZON));
  const cut = upcoming.length > kept.length;
  const continues = irregular.some((m) => !m.endDate || m.endDate >= after);
  if (!cut && !continues) return [...repeating, ...kept];
  // Opening the app schedules the next batch, so ask for that before this one runs out.
  const last = kept[kept.length - 1]?.when;
  const date = cut && last?.kind === 'date' ? last.date : dateKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() + HORIZON - 1));
  return [...repeating, ...kept, { when: { kind: 'date', date }, time: '19:00', title: '請打開 PillPal 📅', body: '打開一次，才能繼續排定之後的吃藥提醒。' }];
}

export const FOLLOW_UP_MINUTES = 30;

export interface FollowUp {
  at: Date;
  title: string;
  body: string;
}

/**
 * Second reminders for doses not yet marked, from yesterday (for one due just before midnight) to
 * the day after tomorrow. Marking a dose removes its follow-up when these are planned again.
 */
export function planFollowUps(medicines: Medicine[], log: DoseLog, now: Date): FollowUp[] {
  return [-1, 0, 1, 2].flatMap((offset) => {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
    return groupByTime(dosesForDay(medicines, log, day)).flatMap(({ time, doses }): FollowUp[] => {
      const open = doses.filter((d) => d.status !== 'taken').map((d) => d.medicine);
      const at = new Date(atTime(dateKey(day), time).getTime() + FOLLOW_UP_MINUTES * 60_000);
      if (open.length === 0 || at <= now) return [];
      // Worded so that someone who took it without marking it does not take it again.
      return [{ at, title: `${time} 的藥還沒記錄 ⏰`, body: `${reminderText(open).body}。若已經吃了請按「我吃了」，不要重複吃。` }];
    });
  });
}
