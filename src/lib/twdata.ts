// Downloads the drug list once and keeps a copy on the device.
import AsyncStorage from '@react-native-async-storage/async-storage';

import { readSavedData, writeSavedData } from './dataCache';
import type { TwData } from './twdrugs';

const DATA_URL = 'https://coherent17.github.io/pillpal/data/tw-drugs.json';
const SAVED_AT = 'pillpal:drugs-saved-at';
const WEEK = 7 * 24 * 60 * 60 * 1000;

async function download(): Promise<TwData> {
  const response = await fetch(DATA_URL);
  if (!response.ok) throw new Error();
  const text = await response.text();
  const data: TwData = JSON.parse(text);
  // Saving is only an optimisation, so a failure here must not break the search.
  writeSavedData(text)
    .then(() => AsyncStorage.setItem(SAVED_AT, String(Date.now())))
    .catch(() => {});
  return data;
}

async function load(): Promise<TwData> {
  try {
    const text = await readSavedData();
    if (text) {
      const data: TwData = JSON.parse(text);
      const savedAt = Number(await AsyncStorage.getItem(SAVED_AT));
      // Use the saved copy right away and refresh an old one in the background.
      if (Date.now() - savedAt > WEEK) download().catch(() => {});
      return data;
    }
  } catch {
    // No usable saved copy: download it again.
  }
  return download();
}

let cache: Promise<TwData> | undefined;

export function loadTwDrugs(): Promise<TwData> {
  cache ??= load().catch(() => {
    cache = undefined; // allow a retry
    throw new Error('無法下載藥品資料，請檢查網路後再試一次。');
  });
  return cache;
}
