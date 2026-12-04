import AsyncStorage from '@react-native-async-storage/async-storage';

import { DEFAULT_SETTINGS, type Settings } from './settings';
import type { DoseLog, Medicine } from './types';

const KEY = 'pillpal:v1';

export interface Data {
  medicines: Medicine[];
  log: DoseLog;
}

export async function loadData(): Promise<Data> {
  const stored = await AsyncStorage.getItem(KEY);
  return stored ? JSON.parse(stored) : { medicines: [], log: {} };
}

export function saveData(data: Data): Promise<void> {
  return AsyncStorage.setItem(KEY, JSON.stringify(data));
}

const SETTINGS_KEY = 'pillpal:settings';

export async function loadSettings(): Promise<Settings> {
  const stored = await AsyncStorage.getItem(SETTINGS_KEY);
  return { ...DEFAULT_SETTINGS, ...(stored ? JSON.parse(stored) : {}) };
}

export function saveSettings(settings: Settings): Promise<void> {
  return AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}
