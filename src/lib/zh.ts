import type { PillColor, PillShape } from './types';

export const COLOR_LABELS: Record<PillColor, string> = {
  White: '白色', Yellow: '黃色', Orange: '橘色', Pink: '粉紅色', Red: '紅色', Blue: '藍色',
  Green: '綠色', Purple: '紫色', Brown: '棕色', Gray: '灰色', Other: '其他',
};

export const SHAPE_LABELS: Record<PillShape, string> = {
  Round: '圓形', Oval: '橢圓形', Capsule: '膠囊', Square: '四邊形', Other: '其他',
};

export const COMMON_SYMPTOMS = ['頭痛', '發燒', '咳嗽', '鼻塞', '胃痛', '腹瀉', '便秘', '失眠', '高血壓', '糖尿病', '關節痛', '過敏'];

/** openFDA only understands English, so common side effects are mapped both ways. */
export const SIDE_EFFECTS: Record<string, string> = {
  頭暈: 'dizziness', 頭痛: 'headache', 噁心: 'nausea', 嘔吐: 'vomiting', 腹瀉: 'diarrhea', 便秘: 'constipation',
  嗜睡: 'drowsiness', 失眠: 'insomnia', 皮疹: 'rash', 口乾: 'dry mouth', 疲倦: 'fatigue', 咳嗽: 'cough',
};

const REACTIONS: Record<string, string> = {
  ...Object.fromEntries(Object.entries(SIDE_EFFECTS).map(([zh, en]) => [en, zh])),
  somnolence: '嗜睡', pain: '疼痛', 'drug ineffective': '藥效不佳', dyspnoea: '呼吸困難', diarrhoea: '腹瀉',
  pruritus: '搔癢', anxiety: '焦慮', arthralgia: '關節痛', asthenia: '虛弱無力', fall: '跌倒', depression: '憂鬱',
  hypertension: '高血壓', hypotension: '低血壓', pyrexia: '發燒', 'back pain': '背痛', 'abdominal pain': '腹痛',
  'abdominal pain upper': '上腹痛', 'pain in extremity': '四肢疼痛', malaise: '身體不適', 'off label use': '仿單外使用',
  'acute kidney injury': '急性腎損傷', 'weight decreased': '體重減輕', 'decreased appetite': '食慾下降',
  'feeling abnormal': '感覺異常', pneumonia: '肺炎', anaemia: '貧血', urticaria: '蕁麻疹', toxicity: '毒性反應',
};

export const reactionLabel = (term: string) => (REACTIONS[term] ? `${REACTIONS[term]}（${term}）` : term);

export const EMOJI: Record<string, string> = {
  頭痛: '🤕', 發燒: '🤒', 咳嗽: '😷', 鼻塞: '🤧', 胃痛: '🤢', 腹瀉: '🚽', 便秘: '😣', 失眠: '🌙', 高血壓: '❤️', 糖尿病: '🍬',
  關節痛: '🦵', 過敏: '🌸', 頭暈: '💫', 噁心: '🤢', 嘔吐: '🤮', 嗜睡: '😴', 皮疹: '🔴', 口乾: '💧', 疲倦: '🥱',
};
