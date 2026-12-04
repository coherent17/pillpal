import { buildCalendar } from './ics';
import type { Medicine } from './types';

export const canExportCalendar = true;

export function exportCalendar(medicines: Medicine[]): void {
  const url = URL.createObjectURL(new Blob([buildCalendar(medicines, new Date())], { type: 'text/calendar' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'pillpal-reminders.ics';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
