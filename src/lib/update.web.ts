// Web: the page checks whether a newer build has been published and offers to reload.
import type { UpdateInfo } from './version';

export type { UpdateInfo };

// A string filled in by the web build; empty when running locally.
declare const process: { env: Record<string, string | undefined> };
const BUILD = process.env.EXPO_PUBLIC_BUILD_ID;

export const installedVersion = 'web';
export const installsInApp = true;

export async function checkForUpdate(): Promise<UpdateInfo | null> {
  if (!BUILD) return null;
  try {
    const response = await fetch(`version.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!response.ok) return null;
    const { build } = await response.json();
    return build && String(build) !== BUILD ? { version: 'web', page: location.href } : null;
  } catch {
    return null;
  }
}

export async function installUpdate(): Promise<'page'> {
  try {
    await (await navigator.serviceWorker?.getRegistration())?.update();
  } catch {
    // Reloading fetches the newest page anyway.
  }
  location.reload();
  return 'page';
}
