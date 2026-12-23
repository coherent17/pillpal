import { parseBackup, serializeBackup } from '../src/lib/backup';
import { cheer, moodFor } from '../src/lib/cheer';
import { growth, streak } from '../src/lib/garden';
import { badges } from '../src/lib/badges';
import { addWater, countdown, parseDate } from '../src/lib/daily';
import { daysLeft, flipDose, runningLow, setDoses } from '../src/lib/doses';
import { EMPTY_PROFILE, readMeasurement } from '../src/lib/health';
import { emergencyText, todayReport } from '../src/lib/summary';
import { cleanData } from '../src/lib/backup';
import { cleanSettings, DEFAULT_SETTINGS } from '../src/lib/settings';
import { isNewer, parseRelease } from '../src/lib/version';
import { buildCalendar } from '../src/lib/ics';
import { relocatePhoto } from '../src/lib/photoPath';
import { planFollowUps, planReminders } from '../src/lib/plan';
import { buildSearch, chunkText, cleanTerm, toDrugInfo, toPoints } from '../src/lib/openfda';
import { describeSchedule, isDueOn, doseKey, dosesForDay, focusGroup, groupByTime, lastBatch, mixedMeals, nextStep, parseTime, periodOf, pruneLog, reminderSlots, toggleTime, weekHistory } from '../src/lib/schedule';
import { categoryLabel, indicationPoints, ingredientNames, searchByLook, searchByName, searchBySymptom, type TwDrug } from '../src/lib/twdrugs';
import type { Data } from '../src/lib/storage';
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
  const empty = { measurements: [], profile: EMPTY_PROFILE, water: {}, appointments: [] };
  const data = { ...empty, medicines: [{ ...med, photoUri: 'file:///other/phone.jpg', stock: 5 }], log: { k: 'v' } };
  const restored = parseBackup(serializeBackup(data));
  expect(restored).toEqual({ ...empty, medicines: [{ ...med, stock: 5 }], log: { k: 'v' } });
  expect(() => parseBackup('hello')).toThrow('這不是');
  expect(() => parseBackup('{"medicines":[]}')).toThrow('這不是');
  expect(() => parseBackup(serializeBackup({ ...empty, medicines: [{ ...med, times: ['99:00'] }], log: {} }))).toThrow('不完整');
});

const base = { log: {}, measurements: [], profile: EMPTY_PROFILE, water: {}, appointments: [] };

test('taking a dose uses up pills and undo gives them back', () => {
  const now = new Date(2026, 11, 4, 9, 0);
  const key = doseKey(now, 'a', '08:00');
  const start = { ...base, medicines: [{ ...med, stock: 1, perDose: 2 }] };
  const taken = flipDose(start, key, now);
  expect(taken.medicines[0].stock).toBe(0);
  expect(flipDose(taken, key, now).medicines[0].stock).toBe(1);
  expect(daysLeft({ ...med, stock: 9 })).toBe(4);
  expect(daysLeft(med)).toBeNull();
});

test('health records reject typing mistakes', () => {
  const now = new Date(2026, 11, 4);
  expect(readMeasurement('bp', { value: '120', value2: '80', pulse: '' }, now)).toMatchObject({ value: 120, value2: 80 });
  expect(typeof readMeasurement('bp', { value: '80', value2: '120', pulse: '' }, now)).toBe('string');
  expect(typeof readMeasurement('sugar', { value: '', value2: '', pulse: '' }, now)).toBe('string');
});

test('reports for family and emergencies', () => {
  const data = { ...base, medicines: [{ ...med, meal: '飯後' as const }] };
  expect(todayReport(data, new Date(2026, 11, 4, 9, 0))).toContain('未服用 08:00 Aspirin');
  expect(emergencyText({ ...EMPTY_PROFILE, allergies: '青黴素' }, data.medicines)).toContain('過敏：青黴素');
  // The emergency card lists which medicines only, not how often or when.
  const card = emergencyText(EMPTY_PROFILE, [...data.medicines, { ...data.medicines[0], id: 'x' }]);
  expect(card).toContain('・Aspirin');
  expect(card.match(/Aspirin/g)).toHaveLength(1);
  expect(card).not.toMatch(/飯後|每天|08:00|tablet/);
});

test('the mascot reacts to the day', () => {
  const noon = new Date(2026, 11, 4, 12, 0);
  expect(moodFor(dosesForDay([med], {}, noon), noon)).toBe('worried');
  const log = { [doseKey(noon, 'a', '08:00')]: 'x', [doseKey(noon, 'a', '20:00')]: 'x' };
  expect(moodFor(dosesForDay([med], log, noon), noon)).toBe('happy');
  expect(moodFor([], new Date(2026, 11, 4, 23, 0))).toBe('sleepy');
  expect(cheer('sleepy', 2)).toBe(cheer('sleepy', 0));
});

test('the garden grows with recorded doses', () => {
  const now = new Date(2026, 11, 4, 9, 0);
  expect(growth({})).toMatchObject({ stage: 0, remaining: 1 });
  const log = { '2026-12-02|a|08:00': 'x', '2026-12-03|a|08:00': 'x' };
  expect(growth(log)).toMatchObject({ stage: 1, remaining: 4 });
  expect(streak(log, now)).toBe(2);
  expect(streak({ ...log, '2026-12-04|a|08:00': 'x' }, now)).toBe(3);
  expect(streak({ '2026-12-01|a|08:00': 'x' }, now)).toBe(0);
});

test('long text is split for translation without cutting words', () => {
  const chunks = chunkText('alpha beta gamma delta epsilon', 12);
  expect(chunks.every((c) => c.length <= 12)).toBe(true);
  expect(chunks.join(' ')).toBe('alpha beta gamma delta epsilon');
});

test('water, visit dates and badges', () => {
  const now = new Date(2026, 11, 4, 9, 0);
  expect(addWater({}, now, -1)).toEqual({ '2026-12-04': 0 });
  expect(parseDate('12/20', now)).toBe('2026-12-20');
  expect(parseDate('1/5', now)).toBe('2027-01-05');
  expect(parseDate('2/30', now)).toBeNull();
  expect(countdown('2026-12-05', now)).toBe('明天');
  const data = { ...base, medicines: [], water: { '2026-12-04': 8 } };
  expect(badges(data, now).filter((b) => b.earned).map((b) => b.id)).toEqual(['water']);
});

test('doses at the same time are grouped and recorded together', () => {
  const noon = new Date(2026, 11, 4, 12, 0);
  const other: Medicine = { ...med, id: 'b', times: ['08:00'], stock: 5, meal: '飯前' };
  const start: Data = { ...base, medicines: [{ ...med, meal: '飯後' }, other] };
  const today = (data: Data) => dosesForDay(data.medicines, data.log, noon);
  const groups = groupByTime(today(start));
  expect(groups.map((g) => [g.time, g.doses.length, g.status])).toEqual([['08:00', 2, 'due'], ['20:00', 1, 'upcoming']]);
  expect(mixedMeals(groups[0].doses)).toBe(true);

  const keys = groups[0].doses.map((d) => d.key);
  const taken = setDoses(start, keys, true, noon);
  expect(focusGroup(groupByTime(today(taken)))?.time).toBe('20:00');
  expect(lastBatch(today(taken), taken.log).map((d) => d.key)).toEqual(keys);
  expect(taken.medicines[1].stock).toBe(4);
  // Recording again changes nothing, and undo restores the pill count.
  expect(setDoses(taken, keys, true, noon)).toEqual(taken);
  expect(setDoses(taken, keys, false, noon).medicines[1].stock).toBe(5);
  expect(lastBatch(today(start), start.log)).toEqual([]);
});

test('medicines at the same time share one reminder', () => {
  const other: Medicine = { ...med, id: 'b', name: 'B', dose: '', times: ['08:00'], meal: '飯前' };
  const slots = reminderSlots([{ ...med, name: 'A', dose: '1 顆' }, other]);
  expect(slots.map((s) => s.time)).toEqual(['08:00', '20:00']);
  expect(slots[0]).toMatchObject({ title: '該吃藥了 💊（2 種）', body: 'A 1 顆、B 飯前' });
  expect(slots[1]).toMatchObject({ title: '該吃藥了 💊', body: 'A 1 顆' });
});

test('medicines can be due on some days only', () => {
  const friday = new Date(2026, 11, 4, 9, 0);
  const weekly: Medicine = { ...med, weekdays: [1, 5] };
  const alternate: Medicine = { ...med, everyDays: 2, startDate: '2026-12-03' };
  const course: Medicine = { ...med, endDate: '2026-12-04' };
  expect(isDueOn(weekly, friday)).toBe(true);
  expect(isDueOn(weekly, new Date(2026, 11, 5))).toBe(false);
  expect(isDueOn(alternate, friday)).toBe(false);
  expect(isDueOn(alternate, new Date(2027, 0, 2))).toBe(true);
  expect(isDueOn(course, friday)).toBe(true);
  expect(isDueOn(course, new Date(2026, 11, 5))).toBe(false);
  expect(dosesForDay([{ ...med, asNeeded: true, times: [] }, alternate], {}, friday)).toEqual([]);
  expect(describeSchedule(weekly, friday)).toBe('每週一、五');
  expect(describeSchedule(course, friday)).toBe('每天，吃到 12/4');
  expect(daysLeft({ ...med, times: ['08:00'], weekdays: [1], stock: 2 })).toBe(14);
  expect(runningLow([{ ...med, stock: 6, endDate: '2026-12-05' }], friday)).toEqual([]);
});

test('reminders repeat where possible and are otherwise dated', () => {
  const now = new Date(2026, 11, 4, 9, 0);
  const daily: Medicine = { ...med, times: ['08:00'] };
  expect(planReminders([daily], now).map((p) => p.when)).toEqual([{ kind: 'daily' }]);
  const weekly: Medicine = { ...med, id: 'w', name: 'W', times: ['08:00'], weekdays: [1] };
  const plan = planReminders([daily, weekly], now);
  expect(plan).toHaveLength(7);
  expect(plan.filter((p) => p.body.includes('W')).map((p) => p.when)).toEqual([{ kind: 'weekly', weekday: 1 }]);
  const course: Medicine = { ...med, times: ['08:00', '20:00'], endDate: '2026-12-05' };
  expect(planReminders([course], now).map((p) => `${(p.when as { date: string }).date} ${p.time}`))
    .toEqual(['2026-12-04 20:00', '2026-12-05 08:00', '2026-12-05 20:00']);
  const endless = planReminders([{ ...med, everyDays: 2, startDate: '2026-12-04' }], now);
  expect(endless[endless.length - 1].title).toContain('請打開');
  expect(planReminders([{ ...med, everyDays: 2, startDate: '2026-12-04' }], now, 10).length).toBeLessThanOrEqual(10);
});

test('the calendar follows weekdays and course length', () => {
  const ics = buildCalendar([{ ...med, times: ['08:00'], weekdays: [1], endDate: '2026-12-31' }, { ...med, asNeeded: true, times: [] }], new Date(2026, 11, 4));
  expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(1);
  expect(ics).toContain('DTSTART:20261207T080000');
  expect(ics).toContain('RRULE:FREQ=WEEKLY;BYDAY=MO;UNTIL=20261231T235959');
});

test('an unmarked dose is followed up half an hour later', () => {
  const now = new Date(2026, 11, 4, 8, 10);
  const medicine: Medicine = { ...med, times: ['08:00', '23:45'] };
  const first = planFollowUps([medicine], {}, now)[0];
  expect(first.at).toEqual(new Date(2026, 11, 4, 8, 30));
  expect(first.body).toContain('不要重複吃');
  const marked = planFollowUps([medicine], { [doseKey(now, 'a', '08:00')]: 'x' }, now);
  expect(marked[0].at).toEqual(new Date(2026, 11, 5, 0, 15));
  // Just after midnight, last night's follow-up is still pending.
  expect(planFollowUps([medicine], {}, new Date(2026, 11, 5, 0, 5))[0].at).toEqual(new Date(2026, 11, 5, 0, 15));
});

test('a photo is found again after the app folder moves', () => {
  expect(relocatePhoto('file:///old/Documents/pills/1.jpg', 'file:///new/Documents/')).toBe('file:///new/Documents/pills/1.jpg');
  expect(relocatePhoto('https://example.com/pills/1.jpg', 'file:///new/')).toBe('https://example.com/pills/1.jpg');
  expect(relocatePhoto('data:image/jpeg;base64,AAAA', 'file:///new/')).toBe('data:image/jpeg;base64,AAAA');
});

test('damaged saved data is repaired instead of stopping the app', () => {
  const data = cleanData({
    medicines: [
      { id: 'a', name: '好藥', times: ['8:5', '08:05', 'x', 7], color: 'Pink', shape: 'Capsule' },
      { id: 'b' },
      'junk',
      { id: 'c', name: '壞顏色', times: 'oops', color: 'Plaid', shape: 5, weekdays: [9] },
    ],
    log: { '2026-12-04|a|08:00': 'x', bad: 5 },
    measurements: [{ id: '1' }, 'junk'],
    appointments: 'no',
    water: { '2026-12-04': -1 },
    profile: 7,
  }, false);
  expect(data.medicines.map((m) => [m.id, m.times, m.color, m.shape, m.weekdays])).toEqual([
    ['a', ['08:05'], 'Pink', 'Capsule', undefined],
    ['c', [], 'Other', 'Other', undefined],
  ]);
  expect(data).toMatchObject({ log: { '2026-12-04|a|08:00': 'x' }, measurements: [], appointments: [], water: {} });
  expect(cleanData(null, false).medicines).toEqual([]);
  expect(() => cleanData({ medicines: [{ id: 'b' }] }, true)).toThrow();
});

test('stored settings with unexpected values fall back to the defaults', () => {
  expect(cleanSettings({})).toEqual(DEFAULT_SETTINGS);
  expect(cleanSettings(null)).toEqual(DEFAULT_SETTINGS);
  expect(cleanSettings({ textSize: 'gigantic', outfit: 'cape', easy: 'yes', followUp: false, voice: '' }))
    .toEqual({ ...DEFAULT_SETTINGS, followUp: false });
  expect(cleanSettings({ easy: true, textSize: 'huge', outfit: 'bow', voice: 'a.m4a' }))
    .toMatchObject({ easy: true, textSize: 'huge', outfit: 'bow', voice: 'a.m4a' });
});

test('a newer release is recognised and only usable releases are offered', () => {
  expect(isNewer('v0.4.1', '0.4.0')).toBe(true);
  expect(isNewer('0.10.0', '0.9.9')).toBe(true);
  expect(isNewer('0.4.0', '0.4.0')).toBe(false);
  expect(isNewer('0.3.9', '0.4.0')).toBe(false);
  expect(isNewer('nightly', '0.4.0')).toBe(false);
  const release = {
    tag_name: 'v0.5.0',
    html_url: 'https://github.com/coherent17/pillpal/releases/tag/v0.5.0',
    assets: [{ name: 'pillpal-unsigned.ipa', browser_download_url: 'https://github.com/x/ipa' }, { name: 'pillpal.apk', browser_download_url: 'https://github.com/x/apk' }],
  };
  expect(parseRelease(release)).toEqual({ version: '0.5.0', page: release.html_url, apk: 'https://github.com/x/apk' });
  expect(parseRelease({ ...release, draft: true })).toBeNull();
  expect(parseRelease({ tag_name: 'preview' })).toBeNull();
  // Links to anywhere but GitHub are ignored.
  const odd = parseRelease({ ...release, assets: [{ name: 'pillpal.apk', browser_download_url: 'http://evil.example/a.apk' }] });
  expect(odd?.apk).toBeUndefined();
});
