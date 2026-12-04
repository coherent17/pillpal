// English drug label text to Traditional Chinese, shown inside the app.
// Uses the browser's own translator when it is ready, otherwise the free MyMemory service,
// which receives only public label text and allows a limited amount per day.
import AsyncStorage from '@react-native-async-storage/async-storage';

import { chunkText } from './openfda';

const SERVICE = 'https://api.mymemory.translated.net/get';
const PREFIX = 'pillpal:zh:';

export class TranslationLimit extends Error {
  constructor() {
    super('今天的免費翻譯額度用完了，請明天再試。');
  }
}

async function onDevice(text: string): Promise<string | null> {
  try {
    const translator = (globalThis as any).Translator;
    const languages = { sourceLanguage: 'en', targetLanguage: 'zh-Hant' };
    if ((await translator?.availability(languages)) !== 'available') return null;
    return await (await translator.create(languages)).translate(text);
  } catch {
    return null;
  }
}

async function online(text: string): Promise<string> {
  const response = await fetch(`${SERVICE}?q=${encodeURIComponent(text)}&langpair=${encodeURIComponent('en|zh-TW')}`);
  const body = await response.json().catch(() => null);
  if (response.status === 429 || body?.quotaFinished || Number(body?.responseStatus) === 429) throw new TranslationLimit();
  if (!response.ok || Number(body?.responseStatus) !== 200) throw new Error('翻譯失敗，請稍後再試。');
  return String(body.responseData.translatedText);
}

const memory = new Map<string, string>();

/** Translations are saved, so reading the same text again costs nothing. */
export async function translate(text: string): Promise<string> {
  const known = memory.get(text) ?? (await AsyncStorage.getItem(PREFIX + text).catch(() => null));
  if (known) return known;
  const parts: string[] = [];
  for (const chunk of chunkText(text)) parts.push((await onDevice(chunk)) ?? (await online(chunk)));
  const result = parts.join('');
  memory.set(text, result);
  AsyncStorage.setItem(PREFIX + text, result).catch(() => {});
  return result;
}
