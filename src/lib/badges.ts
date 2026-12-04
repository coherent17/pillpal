// Achievements. Some of them unlock something for the mascot to wear.
import { WATER_GOAL } from './daily';
import { streak } from './garden';
import type { Data } from './storage';

export type Outfit = 'none' | 'bow' | 'glasses' | 'hat' | 'crown';

export const OUTFITS: Record<Outfit, string> = { none: '不戴', bow: '蝴蝶結', glasses: '墨鏡', hat: '紳士帽', crown: '皇冠' };

export interface Badge {
  id: string;
  emoji: string;
  name: string;
  hint: string;
  unlocks?: Outfit;
  earned: boolean;
}

export function badges(data: Data, now: Date): Badge[] {
  const doses = Object.keys(data.log).length;
  const days = streak(data.log, now);
  return [
    { id: 'first', emoji: '🌱', name: '第一步', hint: '記錄第一次吃藥', unlocks: 'bow', earned: doses >= 1 },
    { id: 'water', emoji: '💧', name: '水噹噹', hint: `一天喝滿 ${WATER_GOAL} 杯水`, unlocks: 'glasses', earned: Object.values(data.water).some((n) => n >= WATER_GOAL) },
    { id: 'health', emoji: '❤️', name: '健康偵探', hint: '記錄 3 次健康數值', unlocks: 'hat', earned: data.measurements.length >= 3 },
    { id: 'week', emoji: '👑', name: '一週達人', hint: '連續 7 天記錄吃藥', unlocks: 'crown', earned: days >= 7 },
    { id: 'safety', emoji: '🆘', name: '有備無患', hint: '填寫緊急聯絡電話', earned: !!data.profile.contactPhone },
  ];
}
