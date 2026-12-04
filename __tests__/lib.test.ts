import { parseBackup, serializeBackup } from '../src/lib/backup';
import { buildCalendar } from '../src/lib/ics';
import { buildSearch, cleanTerm, toDrugInfo, toPoints } from '../src/lib/openfda';
import { doseKey, dosesForDay, nextStep, parseTime, periodOf, pruneLog, toggleTime, weekHistory } from '../src/lib/schedule';
import { categoryLabel, indicationPoints, ingredientNames, searchByLook, searchByName, searchBySymptom, type TwDrug } from '../src/lib/twdrugs';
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
  expect(ics).toContain('SUMMARY:服用 A\\, B（1 tablet）');
});

test('search terms cannot inject query syntax', () => {
  expect(cleanTerm('head"ache) OR (x:')).toBe('head ache OR x');
  expect(cleanTerm('頭痛')).toBe('');
  expect(buildSearch('symptom', 'headache')).toBe('indications_and_usage:"headache" AND _exists_:openfda.generic_name');
});

test('toDrugInfo tolerates missing fields', () => {
  expect(toDrugInfo({ id: '1' })).toMatchObject({ brandName: '未知品名', uses: '', sideEffects: '' });
});

const drugs: TwDrug[] = [
  { id: '1', zh: '普拿疼膜衣錠', en: 'PANADOL', use: '退燒、止痛(緩解頭痛)。', cat: '醫師藥師藥劑生指示藥品', ing: ['ACETAMINOPHEN (EQ TO PARACETAMOL)'], colors: ['白'], shapes: ['橢圓形'], mark: 'P 500', img: 'x' },
  { id: '2', zh: '某處方錠', en: 'OTHER', use: '偏頭痛。', cat: '須由醫師處方使用', colors: ['紅', '白'], shapes: ['圓形'], img: 'y' },
];

test('Taiwan drugs can be found by name, symptom and appearance', () => {
  expect(searchByName(drugs, 'panadol').map((d) => d.id)).toEqual(['1']);
  expect(searchByName(drugs, 'paracetamol').map((d) => d.id)).toEqual(['1']);
  expect(searchBySymptom(drugs, '頭痛').map((d) => d.id)).toEqual(['1', '2']);
  expect(searchByLook(drugs, { color: 'White' }).map((d) => d.id)).toEqual(['1', '2']);
  expect(searchByLook(drugs, { color: 'Red', shape: 'Round' }).map((d) => d.id)).toEqual(['2']);
  expect(searchByLook(drugs, { mark: 'p500' }).map((d) => d.id)).toEqual(['1']);
  expect(searchByLook(drugs, {})).toEqual([]);
});

test('drug details are cleaned up for display', () => {
  expect(ingredientNames(drugs[0])).toEqual(['ACETAMINOPHEN']);
  expect(categoryLabel(drugs[0])).toBe('指示藥');
  expect(categoryLabel(drugs[1])).toBe('處方藥');
  expect(indicationPoints('退燒。止痛；')).toEqual(['退燒', '止痛']);
  expect(toPoints('6 ADVERSE REACTIONS Nausea may occur. Stop if rash appears. • Dizziness')).toEqual(['Nausea may occur.', 'Stop if rash appears.', 'Dizziness']);
});

test('quick time buttons add and remove times', () => {
  expect(toggleTime('08:00', '21:00')).toBe('08:00, 21:00');
  expect(toggleTime('8, 21:00', '08:00')).toBe('21:00');
  expect(toggleTime('', '12:00')).toBe('12:00');
});

test('home page summary', () => {
  const now = new Date(2026, 11, 4, 12, 30);
  const log = { [doseKey(now, 'a', '08:00')]: 'x', '2026-12-02|a|08:00': 'y' };
  expect(nextStep(dosesForDay([med], log, now), now)).toBe('下一次 20:00，還有 7 小時 30 分鐘');
  expect(nextStep(dosesForDay([med], {}, now), now)).toBe('有 1 次的藥還沒吃');
  expect(periodOf('08:00')).toBe('早上');
  expect(periodOf('21:00')).toBe('睡前');
  expect(weekHistory(log, now).map((d) => d.taken)).toEqual([0, 0, 0, 0, 1, 0, 1]);
});

test('backups round-trip and bad files are rejected', () => {
  const data = { medicines: [{ ...med, photoUri: 'file:///other/phone.jpg' }], log: { k: 'v' } };
  const restored = parseBackup(serializeBackup(data));
  expect(restored).toEqual({ medicines: [med], log: { k: 'v' } });
  expect(() => parseBackup('hello')).toThrow('這不是');
  expect(() => parseBackup('{"medicines":[]}')).toThrow('這不是');
  expect(() => parseBackup(serializeBackup({ medicines: [{ ...med, times: ['99:00'] }], log: {} }))).toThrow('不完整');
});
