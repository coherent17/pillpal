import { Platform } from 'react-native';

/** True inside the web app that was added to an iPhone or iPad Home Screen. */
export function isIosHomeScreenApp(): boolean {
  return Platform.OS === 'web' && typeof navigator !== 'undefined' && /iPhone|iPad|iPod/.test(navigator.userAgent) && (navigator as any).standalone === true;
}
