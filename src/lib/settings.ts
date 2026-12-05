import type { Outfit } from './badges';

export const TEXT_SIZES = { normal: 1.2, large: 1.4, huge: 1.6 } as const;

export type TextSize = keyof typeof TEXT_SIZES;

export interface Settings {
  /** A home page with one dose at a time and very large buttons. */
  easy: boolean;
  textSize: TextSize;
  highContrast: boolean;
  /** The animation shown after taking a dose. */
  celebrate: boolean;
  /** What the mascot is wearing. */
  outfit: Outfit;
}

export const DEFAULT_SETTINGS: Settings = { easy: false, textSize: 'normal', highContrast: false, celebrate: true, outfit: 'none' };
