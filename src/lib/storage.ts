import AsyncStorage from '@react-native-async-storage/async-storage';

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
