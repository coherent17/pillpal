export const TEXT_SIZES = { normal: 1.2, large: 1.4, huge: 1.6 } as const;

export type TextSize = keyof typeof TEXT_SIZES;

export interface Settings {
  textSize: TextSize;
  highContrast: boolean;
  /** The animation shown after taking a dose. */
  celebrate: boolean;
}

export const DEFAULT_SETTINGS: Settings = { textSize: 'normal', highContrast: false, celebrate: true };
