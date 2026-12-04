import { MD3LightTheme, type MD3Theme } from 'react-native-paper';

// Older eyes: scale every Material text style up.
const SCALE = 1.2;

const fonts = Object.fromEntries(
  Object.entries(MD3LightTheme.fonts).map(([name, font]) => [
    name,
    'fontSize' in font
      ? { ...font, fontSize: Math.round(font.fontSize! * SCALE), lineHeight: Math.round(font.lineHeight! * SCALE) }
      : font,
  ]),
) as MD3Theme['fonts'];

export const theme: MD3Theme = {
  ...MD3LightTheme,
  fonts,
  colors: {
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
  },
};

export const SUCCESS = '#1e6b34';
