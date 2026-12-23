// Comparing app versions, and reading the newest release from GitHub.

export interface UpdateInfo {
  /** For example "0.4.1", or "web" for a newer copy of the web app. */
  version: string;
  /** Where to read about or download the release. */
  page: string;
  /** The Android app file, when the release has one. */
  apk?: string;
}

const parts = (version: string) => (version.replace(/^v/i, '').match(/^(\d+)\.(\d+)\.(\d+)/)?.slice(1).map(Number) ?? null);

/** True when `latest` is a higher version than `current`. Anything that is not x.y.z is never newer. */
export function isNewer(latest: string, current: string): boolean {
  const a = parts(latest);
  const b = parts(current);
  if (!a || !b) return false;
  for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] > b[i];
  return false;
}

/** The useful parts of GitHub's "latest release" answer, or null if it is not a usable release. */
export function parseRelease(raw: any): UpdateInfo | null {
  if (typeof raw?.tag_name !== 'string' || !parts(raw.tag_name) || raw.draft || raw.prerelease) return null;
  const apk = (Array.isArray(raw.assets) ? raw.assets : []).find((a: any) => a?.name === 'pillpal.apk');
  const page = typeof raw.html_url === 'string' && raw.html_url.startsWith('https://github.com/') ? raw.html_url : undefined;
  const link = typeof apk?.browser_download_url === 'string' && apk.browser_download_url.startsWith('https://github.com/') ? apk.browser_download_url : undefined;
  return { version: raw.tag_name.replace(/^v/i, ''), page: page ?? 'https://github.com/coherent17/pillpal/releases/latest', ...(link ? { apk: link } : {}) };
}
