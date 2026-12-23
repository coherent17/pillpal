// Android and iPhone apps: finds a newer release on GitHub and, on Android, downloads and starts installing it.
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { File, Paths } from 'expo-file-system';
import * as IntentLauncher from 'expo-intent-launcher';
import { Linking, Platform } from 'react-native';

import { isNewer, parseRelease, type UpdateInfo } from './version';

export type { UpdateInfo };

const LATEST = 'https://api.github.com/repos/coherent17/pillpal/releases/latest';
const CHECKED = 'pillpal:update-check';
const EVERY = 6 * 60 * 60 * 1000;
const APK_NAME = 'pillpal-update.apk';

export const installedVersion = Constants.expoConfig?.version ?? '0.0.0';
/** Only Android can install an update from inside the app. */
export const installsInApp = Platform.OS === 'android';

async function newestRelease(): Promise<UpdateInfo | null> {
  const saved = JSON.parse((await AsyncStorage.getItem(CHECKED).catch(() => null)) ?? 'null') as { at: number; release: UpdateInfo | null } | null;
  if (saved && Date.now() - saved.at < EVERY) return saved.release;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10_000);
  try {
    const response = await fetch(LATEST, { headers: { Accept: 'application/vnd.github+json' }, signal: controller.signal });
    if (!response.ok) return saved?.release ?? null;
    const release = parseRelease(await response.json());
    AsyncStorage.setItem(CHECKED, JSON.stringify({ at: Date.now(), release })).catch(() => {});
    return release;
  } finally {
    clearTimeout(timer);
  }
}

/** The newer release, or null when this one is current or the check could not be made. */
export async function checkForUpdate(): Promise<UpdateInfo | null> {
  try {
    const release = await newestRelease();
    return release && isNewer(release.version, installedVersion) ? release : null;
  } catch {
    return null; // no connection is not worth telling anyone about
  }
}

/** Android downloads the app file and hands it to the system installer, which asks the user to confirm. */
export async function installUpdate(update: UpdateInfo): Promise<'installer' | 'page'> {
  if (!installsInApp || !update.apk) {
    await Linking.openURL(update.page);
    return 'page';
  }
  const target = new File(Paths.cache, APK_NAME);
  if (target.exists) target.delete();
  await File.downloadFileAsync(update.apk, target);
  const id = Constants.expoConfig?.android?.package ?? 'com.coherent17.pillpal';
  await IntentLauncher.startActivityAsync('android.intent.action.VIEW', {
    // The file provider that comes with expo-file-system serves the cache folder.
    data: `content://${id}.FileSystemFileProvider/cached_expo_files/${APK_NAME}`,
    type: 'application/vnd.android.package-archive',
    flags: 1, // FLAG_GRANT_READ_URI_PERMISSION
  });
  return 'installer';
}
