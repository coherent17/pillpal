// What the pill mascot feels and says. Encouragement only; it never gives medical advice.
import type { Dose } from './schedule';

export type Mood = 'happy' | 'calm' | 'worried' | 'sleepy';

export function moodFor(doses: Dose[], now: Date): Mood {
  if (doses.some((d) => d.status === 'due')) return 'worried';
  if (doses.length > 0 && doses.every((d) => d.status === 'taken')) return 'happy';
  const hour = now.getHours();
  return hour >= 22 || hour < 5 ? 'sleepy' : 'calm';
}

const LINES: Record<Mood, string[]> = {
  happy: ['太棒了，今天全部完成！', '您真有毅力！', '今天的您，超有「藥」效！', '我要幫您按一百個讚 👍'],
  calm: [
    '我會幫您記得時間。', '藥丸最怕什麼？怕被忘記！', '記得也要喝水喔。', '好久不見…其實才五秒 😆',
    '有空起來走一走。', '我是膠囊，但不能住人喔。', '戳我會笑，哈哈好癢！',
  ],
  worried: ['有藥還沒吃喔。', '吃完記得按「我吃了」。', '不確定能不能補吃，請問藥師。'],
  sleepy: ['夜深了，早點休息。', '晚安，明天見。'],
};

/** Cycles through the lines as the user taps the mascot. */
export const cheer = (mood: Mood, taps: number) => LINES[mood][taps % LINES[mood].length];
