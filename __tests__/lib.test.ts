import { buildCalendar } from '../src/lib/ics';
import { buildSearch, cleanTerm, toDrugInfo } from '../src/lib/openfda';
import { doseKey, dosesForDay, parseTime, pruneLog } from '../src/lib/schedule';
import type { Medicine } from '../src/lib/types';

const med: Medicine = {
  id: 'a', name: 'Aspirin', dose: '1 tablet', times: ['20:00', '08:00'], color: 'White', shape: 'Round', notes: '',
};

test('parseTime accepts common formats and rejects bad ones', () => {
  expect(parseTime('8')).toBe('08:00');
  expect(parseTime('0805')).toBe('08:05');
  expect(parseTime('20:30')).toBe('20:30');
  expect(parseTime('24:00')).toBeNull();
  expect(parseTime('8:70')).toBeNull();
  expect(parseTime('noon')).toBeNull();
});

test('dosesForDay sorts by time and marks status', () => {
  const now = new Date(2026, 11, 4, 12, 0);
  expect(dosesForDay([med], {}, now).map((d) => [d.time, d.status])).toEqual([['08:00', 'due'], ['20:00', 'upcoming']]);
  const log = { [doseKey(now, 'a', '08:00')]: now.toISOString() };
  expect(dosesForDay([med], log, now)[0].status).toBe('taken');
});

test('pruneLog removes old entries only', () => {
  const log = { '2026-10-01|a|08:00': 'x', '2026-12-03|a|08:00': 'y' };
  expect(Object.keys(pruneLog(log, new Date(2026, 11, 4)))).toEqual(['2026-12-03|a|08:00']);
});

test('calendar has one daily alarm per time and escapes text', () => {
  const ics = buildCalendar([{ ...med, name: 'A, B' }], new Date(2026, 11, 4));
  expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(2);
  expect(ics).toContain('DTSTART:20261204T080000');
  expect(ics).toContain('SUMMARY:Take A\\, B (1 tablet)');
});

test('search terms cannot inject query syntax', () => {
  expect(cleanTerm('head"ache) OR (x:')).toBe('head ache OR x');
  expect(cleanTerm('頭痛')).toBe('');
  expect(buildSearch('symptom', 'headache')).toBe('indications_and_usage:"headache" AND _exists_:openfda.generic_name');
});

test('toDrugInfo tolerates missing fields', () => {
  expect(toDrugInfo({ id: '1' })).toMatchObject({ brandName: 'Unknown brand', uses: '', sideEffects: '' });
});
