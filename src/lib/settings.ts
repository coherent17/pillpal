export const TEXT_SIZES = { normal: 1.2, large: 1.4, huge: 1.6 } as const;

export type TextSize = keyof typeof TEXT_SIZES;

export interface Settings {
  /** A home page with one dose at a time and very large buttons. */
  easy: boolean;
  /** A second reminder when a dose has not been marked half an hour later. */
  followUp: boolean;
  /** A recorded message from family: a file name, or a data URL on the web. */
  voice?: string;
  textSize: TextSize;
  highContrast: boolean;
}

export const DEFAULT_SETTINGS: Settings = { easy: false, followUp: true, textSize: 'normal', highContrast: false };

/** Settings read from storage, with anything unexpected replaced by the default. */
export function cleanSettings(raw: any): Settings {
  const flag = (key: 'easy' | 'followUp' | 'highContrast') => (typeof raw?.[key] === 'boolean' ? raw[key] : DEFAULT_SETTINGS[key]);
  return {
    easy: flag('easy'),
    followUp: flag('followUp'),
    highContrast: flag('highContrast'),
    textSize: Object.keys(TEXT_SIZES).includes(raw?.textSize) ? raw.textSize : DEFAULT_SETTINGS.textSize,
    ...(typeof raw?.voice === 'string' && raw.voice ? { voice: raw.voice } : {}),
  };
}
