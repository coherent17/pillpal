import * as Speech from 'expo-speech';

/** Reads Chinese text aloud, replacing anything already being read. */
export function speak(text: string): void {
  Speech.stop();
  Speech.speak(text, { language: 'zh-TW', rate: 0.9 });
}
