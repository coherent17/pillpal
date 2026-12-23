import { parseBackup, serializeBackup } from './backup';
import { dateKey } from './schedule';
import type { Data } from './storage';

export async function saveBackupFile(data: Data): Promise<void> {
  const name = `pillpal-backup-${dateKey(new Date())}.json`;
  // A Home Screen app on iPhone cannot reliably download a file, but it can share one to "Files".
  const file = new File([serializeBackup(data)], name, { type: 'application/json' });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return;
    } catch (e) {
      if (e instanceof Error && e.name === 'AbortError') return;
    }
  }
  const url = URL.createObjectURL(new Blob([serializeBackup(data)], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Returns null if the user cancels. */
export function pickBackupFile(): Promise<Data | null> {
  return new Promise((resolve, reject) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.oncancel = () => resolve(null);
    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) return resolve(null);
      file.text().then(parseBackup).then(resolve, reject);
    };
    input.click();
  });
}

/** The clipboard outlives removing the app icon, so it carries a backup from the old icon to the new one. */
export const canCopyBackup = true;

export async function copyBackupText(data: Data): Promise<void> {
  await navigator.clipboard.writeText(serializeBackup(data));
}

/** Throws if what is on the clipboard is not a PillPal backup. */
export async function readBackupText(): Promise<Data> {
  return parseBackup(await navigator.clipboard.readText());
}
