import { MD3LightTheme, type MD3Theme } from 'react-native-paper';

import { TEXT_SIZES, type Settings } from './lib/settings';

function scaledFonts(scale: number) {
  return Object.fromEntries(
    Object.entries(MD3LightTheme.fonts).map(([name, font]) => [
      name,
      'fontSize' in font
        ? { ...font, fontSize: Math.round(font.fontSize! * scale), lineHeight: Math.round(font.lineHeight! * scale) }
        : font,
    ]),
  ) as MD3Theme['fonts'];
}

const COLORS: MD3Theme['colors'] = {
  ...MD3LightTheme.colors,
  primary: '#00696b',
  onPrimary: '#ffffff',
  primaryContainer: '#9cf1f0',
  onPrimaryContainer: '#002020',
  secondaryContainer: '#cce8e7',
  onSecondaryContainer: '#051f20',
  background: '#f4fbfa',
  surface: '#f4fbfa',
  surfaceVariant: '#dae5e4',
  onSurfaceVariant: '#2f3b3b',
  outline: '#5c6b6b',
  // The default higher levels are purple, which shows up in the search box and menus.
  elevation: { level0: 'transparent', level1: '#ffffff', level2: '#e9f4f3', level3: '#e2efee', level4: '#dcebea', level5: '#d6e8e7' },
};

const HIGH_CONTRAST: Partial<MD3Theme['colors']> = {
  primary: '#003f41',
  background: '#ffffff',
  surface: '#ffffff',
  onBackground: '#000000',
  onSurface: '#000000',
  onSurfaceVariant: '#000000',
  onSecondaryContainer: '#000000',
  outline: '#000000',
  error: '#8c0000',
};

export function makeTheme({ textSize, highContrast }: Settings): MD3Theme {
  return {
    ...MD3LightTheme,
    fonts: scaledFonts(TEXT_SIZES[textSize] ?? TEXT_SIZES.normal),
    colors: highContrast ? { ...COLORS, ...HIGH_CONTRAST } : COLORS,
  };
}

export const SUCCESS = '#1e6b34';
