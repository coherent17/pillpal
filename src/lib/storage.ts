import AsyncStorage from '@react-native-async-storage/async-storage';

import type { Appointment, WaterLog } from './daily';
import { cleanData } from './backup';
import type { Measurement, Profile } from './health';
import { cleanSettings, DEFAULT_SETTINGS, type Settings } from './settings';
import type { DoseLog, Medicine } from './types';

const KEY = 'pillpal:v1';

export interface Data {
  medicines: Medicine[];
  log: DoseLog;
  measurements: Measurement[];
  profile: Profile;
  water: WaterLog;
  appointments: Appointment[];
}

export async function loadData(): Promise<Data> {
  const stored = await AsyncStorage.getItem(KEY);
  let saved: unknown = {};
  if (stored) {
    try {
      saved = JSON.parse(stored);
    } catch {
      // Unreadable data is set aside rather than lost, and the app opens empty instead of not at all.
      await AsyncStorage.setItem(`${KEY}:unreadable`, stored).catch(() => {});
    }
  }
  // Data saved by earlier versions lacks the newer fields, and anything damaged is repaired here.
  return cleanData(saved, false);
}

export function saveData(data: Data): Promise<void> {
  return AsyncStorage.setItem(KEY, JSON.stringify(data));
}

const SETTINGS_KEY = 'pillpal:settings';

export async function loadSettings(): Promise<Settings> {
  const stored = await AsyncStorage.getItem(SETTINGS_KEY);
  try {
    return cleanSettings(stored ? JSON.parse(stored) : {});
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: Settings): Promise<void> {
  return AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}
