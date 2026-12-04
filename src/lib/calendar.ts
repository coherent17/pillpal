import type { Medicine } from './types';

/** Native apps have real notifications, so calendar export is web only. */
export const canExportCalendar = false;

export function exportCalendar(_medicines: Medicine[]): void {}
