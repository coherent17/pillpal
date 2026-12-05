// Plain text versions of the user's information, for reading aloud or sending to family.
import { describeMeasurement, KINDS, type Profile } from './health';
import { describeSchedule, dosesForDay, formatDay, hasEnded, takenAsNeeded } from './schedule';
import type { Data } from './storage';
import type { Medicine } from './types';

const medicineLine = (m: Medicine, now: Date) =>
  [m.name, m.dose, m.meal, `${describeSchedule(m, now)} ${m.times.join('、')}`.trim()].filter(Boolean).join('，');

export function todayReport(data: Data, now: Date): string {
  const doses = dosesForDay(data.medicines, data.log, now);
  const lines = doses.map((d) => `${d.status === 'taken' ? '✅ 已服用' : '⬜ 未服用'} ${d.time} ${d.medicine.name}`);
  for (const m of data.medicines.filter((m) => m.asNeeded)) {
    for (const { time } of takenAsNeeded(m.id, data.log, now)) lines.push(`✅ 需要時服用 ${time} ${m.name}`);
  }
  const today = data.measurements.filter((m) => new Date(m.at).toDateString() === now.toDateString());
  return [
    `${formatDay(now)} 用藥回報`,
    ...(lines.length ? lines : ['今天沒有排定的藥']),
    ...today.map((m) => `${KINDS[m.kind].label}：${describeMeasurement(m)}`),
  ].join('\n');
}

export function spokenToday(data: Data, now: Date): string {
  const open = dosesForDay(data.medicines, data.log, now).filter((d) => d.status !== 'taken');
  if (open.length === 0) return '今天沒有還沒吃的藥。';
  return `今天還有 ${open.length} 次藥要吃。${open
    .map((d) => [`${d.time}`, d.medicine.name, d.medicine.dose, d.medicine.meal].filter(Boolean).join('，'))
    .join('。')}。`;
}

export function emergencyText(profile: Profile, medicines: Medicine[], now = new Date()): string {
  const rows: [string, string][] = [
    ['姓名', profile.name],
    ['出生年', profile.birthYear],
    ['血型', profile.bloodType],
    ['過敏', profile.allergies],
    ['疾病', profile.conditions],
    ['緊急聯絡人', [profile.contactName, profile.contactPhone].filter(Boolean).join(' ')],
  ];
  const current = medicines.filter((m) => !hasEnded(m, now));
  return [
    '緊急用藥資料',
    ...rows.filter(([, value]) => value).map(([label, value]) => `${label}：${value}`),
    '目前用藥：',
    ...(current.length ? current.map((m) => `・${medicineLine(m, now)}`) : ['・無紀錄']),
  ].join('\n');
}
