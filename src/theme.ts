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

// Cool grey ground, white panels with fine outlines, one deep teal for actions and an amber for what is next.
const COLORS: MD3Theme['colors'] = {
  ...MD3LightTheme.colors,
  primary: '#00696b',
  onPrimary: '#ffffff',
  primaryContainer: '#d3ebeb',
  onPrimaryContainer: '#00201f',
  secondary: '#4a6363',
  secondaryContainer: '#dae8e8',
  onSecondaryContainer: '#0d1f20',
  background: '#f3f6f7',
  surface: '#ffffff',
  surfaceVariant: '#e4ebed',
  onSurface: '#13262b',
  onSurfaceVariant: '#465a60',
  outline: '#7f9096',
  outlineVariant: '#d9e2e5',
  error: '#b3261e',
  // The default higher levels are purple, which shows up in the search box and menus.
  elevation: { level0: 'transparent', level1: '#ffffff', level2: '#ffffff', level3: '#f7fafa', level4: '#f3f7f7', level5: '#eef3f4' },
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
  outlineVariant: '#000000',
  error: '#8c0000',
};

export function makeTheme({ textSize, highContrast }: Settings): MD3Theme {
  return {
    ...MD3LightTheme,
    roundness: 3,
    fonts: scaledFonts(TEXT_SIZES[textSize] ?? TEXT_SIZES.normal),
    colors: highContrast ? { ...COLORS, ...HIGH_CONTRAST } : COLORS,
  };
}

export const SUCCESS = '#1e6b34';
export const WARNING = '#8a5a00';
