// Marking doses and keeping track of how many pills are left.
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

/** Whole days the remaining pills will last, or null if the user does not track them. */
export function daysLeft(m: Medicine): number | null {
  const daily = perDose(m) * m.times.length;
  return m.stock === undefined || daily <= 0 ? null : Math.floor(m.stock / daily);
}

export const runningLow = (medicines: Medicine[]) =>
  medicines.filter((m) => {
    const days = daysLeft(m);
    return days !== null && days <= 7;
  });
