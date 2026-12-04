// A small reward: the plant grows with the doses recorded in the last 30 days.
import { dateKey } from './schedule';
import type { DoseLog } from './types';

export const STAGES = [
  { from: 0, name: '一顆種子' },
  { from: 1, name: '冒出新芽' },
  { from: 6, name: '長出葉子' },
  { from: 15, name: '含苞待放' },
  { from: 30, name: '開花了' },
] as const;

export function growth(log: DoseLog) {
  const doses = Object.keys(log).length;
  const stage = STAGES.reduce((found, s, index) => (doses >= s.from ? index : found), 0);
  const next = STAGES[stage + 1];
  return {
    doses,
    stage,
    name: STAGES[stage].name,
    remaining: next ? next.from - doses : 0,
    progress: next ? (doses - STAGES[stage].from) / (next.from - STAGES[stage].from) : 1,
  };
}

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
