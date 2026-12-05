import { dateKey, isDueOn } from './schedule';
import type { Medicine } from './types';

const escapeText = (text: string) =>
  text.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1');

const BYDAY = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];

const compact = (date: Date) => dateKey(date).replace(/-/g, '');

function firstDue(m: Medicine, now: Date): Date | undefined {
  for (let offset = 0; offset < 400; offset++) {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
    if (isDueOn(m, day)) return day;
  }
  return undefined;
}

/** Builds a calendar file with one repeating alarm per medicine and time. */
export function buildCalendar(medicines: Medicine[], now: Date): string {
  const stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const events = medicines.flatMap((m) => {
    // A repeating event must begin on a day the medicine is actually due.
    const first = firstDue(m, now);
    if (!first) return [];
    const day = compact(first);
    const rule = [
      m.weekdays?.length ? `FREQ=WEEKLY;BYDAY=${m.weekdays.map((d) => BYDAY[d]).join(',')}` : 'FREQ=DAILY',
      m.everyDays && m.everyDays > 1 ? `INTERVAL=${m.everyDays}` : '',
      m.endDate ? `UNTIL=${m.endDate.replace(/-/g, '')}T235959` : '',
    ].filter(Boolean).join(';');
    return m.times.flatMap((time) => {
      const title = escapeText(`服用 ${m.name}${m.dose ? `（${m.dose}）` : ''}`);
      const hhmm = time.replace(':', '');
      return [
        'BEGIN:VEVENT',
        `UID:${m.id}-${hhmm}@pillpal`,
        `DTSTAMP:${stamp}`,
        // No timezone suffix: the alarm follows the phone's local time.
        `DTSTART:${day}T${hhmm}00`,
        'DURATION:PT15M',
        `RRULE:${rule}`,
        `SUMMARY:${title}`,
        'BEGIN:VALARM',
        'ACTION:DISPLAY',
        `DESCRIPTION:${title}`,
        'TRIGGER:PT0M',
        'END:VALARM',
        'END:VEVENT',
      ];
    });
  });
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//PillPal//EN', ...events, 'END:VCALENDAR', ''].join('\r\n');
}
