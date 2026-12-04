import { parseBackup, serializeBackup } from './backup';
import { dateKey } from './schedule';
import type { Data } from './storage';

export async function saveBackupFile(data: Data): Promise<void> {
  const url = URL.createObjectURL(new Blob([serializeBackup(data)], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `pillpal-backup-${dateKey(new Date())}.json`;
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
