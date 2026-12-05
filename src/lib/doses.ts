// Marking doses and keeping track of how many pills are left.
import { daysUntil } from './daily';
import { hasEnded } from './schedule';
import type { Data } from './storage';
import type { Medicine } from './types';

export const perDose = (m: Medicine) => m.perDose ?? 1;

/** Marks or unmarks a dose and adjusts the remaining pill count to match. */
export function flipDose(data: Data, key: string, now: Date): Data {
  const medicineId = key.split('|')[1];
  const log = { ...data.log };
  const existing = log[key];
  let change = 0;
  const medicines = data.medicines.map((m) => {
    if (m.id !== medicineId || m.stock === undefined) return m;
    // The amount removed is saved with the entry, so undo restores exactly that much.
    change = existing ? Number(existing.split('#')[1] ?? 0) : -Math.min(m.stock, perDose(m));
    return { ...m, stock: Math.max(0, m.stock + change) };
  });
  if (existing) delete log[key];
  else log[key] = change ? `${now.toISOString()}#${-change}` : now.toISOString();
  return { ...data, medicines, log };
}

/** Marks or unmarks several doses at once. Those already in the wanted state are left alone. */
export const setDoses = (data: Data, keys: string[], taken: boolean, now: Date): Data =>
  keys.reduce((d, key) => (!!d.log[key] === taken ? d : flipDose(d, key, now)), data);

/** Whole days the remaining pills will last, or null if that cannot be worked out. */
export function daysLeft(m: Medicine): number | null {
  const share = m.weekdays?.length ? m.weekdays.length / 7 : 1 / (m.everyDays || 1);
  const daily = m.asNeeded ? 0 : perDose(m) * m.times.length * share;
  return m.stock === undefined || daily <= 0 ? null : Math.floor(m.stock / daily + 1e-9);
}

export const runningLow = (medicines: Medicine[], now = new Date()) =>
  medicines.filter((m) => {
    if (m.stock === undefined || hasEnded(m, now)) return false;
    if (m.asNeeded) return m.stock <= perDose(m) * 3;
    const days = daysLeft(m);
    if (days === null || days > 7) return false;
    // No refill is needed when the course finishes before the pills do.
    return !m.endDate || days <= daysUntil(m.endDate, now);
  });

export const stockText = (m: Medicine) => {
  const days = daysLeft(m);
  return days === null ? `剩 ${m.stock}` : `剩 ${m.stock}（約 ${days} 天）`;
};
