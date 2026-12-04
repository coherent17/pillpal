import { dateKey } from './schedule';
import type { Medicine } from './types';

const escapeText = (text: string) =>
  text.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1');

/** Builds a calendar file with one daily repeating alarm per medicine and time. */
export function buildCalendar(medicines: Medicine[], now: Date): string {
  const day = dateKey(now).replace(/-/g, '');
  const stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const events = medicines.flatMap((m) =>
    m.times.flatMap((time) => {
      const title = escapeText(`Take ${m.name}${m.dose ? ` (${m.dose})` : ''}`);
      const hhmm = time.replace(':', '');
      return [
        'BEGIN:VEVENT',
        `UID:${m.id}-${hhmm}@pillpal`,
        `DTSTAMP:${stamp}`,
        // No timezone suffix: the alarm follows the phone's local time.
        `DTSTART:${day}T${hhmm}00`,
        'DURATION:PT15M',
        'RRULE:FREQ=DAILY',
        `SUMMARY:${title}`,
        'BEGIN:VALARM',
        'ACTION:DISPLAY',
        `DESCRIPTION:${title}`,
        'TRIGGER:PT0M',
        'END:VALARM',
        'END:VEVENT',
      ];
    }),
  );
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//PillPal//EN', ...events, 'END:VCALENDAR', ''].join('\r\n');
}
