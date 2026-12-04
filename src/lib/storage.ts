import AsyncStorage from '@react-native-async-storage/async-storage';

import type { Appointment, WaterLog } from './daily';
import { EMPTY_PROFILE, type Measurement, type Profile } from './health';
import { DEFAULT_SETTINGS, type Settings } from './settings';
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
  const saved: Partial<Data> = stored ? JSON.parse(stored) : {};
  // Data saved by earlier versions lacks the newer fields.
  return {
    medicines: saved.medicines ?? [],
    log: saved.log ?? {},
    measurements: saved.measurements ?? [],
    profile: { ...EMPTY_PROFILE, ...saved.profile },
    water: saved.water ?? {},
    appointments: saved.appointments ?? [],
  };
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
