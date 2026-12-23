import { dateKey } from './schedule';
import type { DoseLog } from './types';

/** Days in a row with at least one dose recorded. Today only counts once something is recorded. */
export function streak(log: DoseLog, now: Date): number {
  const days = new Set(Object.keys(log).map((key) => key.slice(0, 10)));
  const date = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (!days.has(dateKey(date))) date.setDate(date.getDate() - 1);
  let count = 0;
  while (days.has(dateKey(date))) {
    count++;
    date.setDate(date.getDate() - 1);
  }
  return count;
}
