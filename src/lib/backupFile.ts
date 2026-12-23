// Android and iOS: photos are files on the phone, so they travel inside the backup as text.
import * as DocumentPicker from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

import { parseBackup, serializeBackup } from './backup';
import { dateKey } from './schedule';
import type { Data } from './storage';
import { photoSource } from './photos';

export async function saveBackupFile(data: Data): Promise<void> {
  const medicines = await Promise.all(
    data.medicines.map(async (m) => {
      if (!m.photoUri?.startsWith('file:')) return m;
      const photo = new File(photoSource(m.photoUri));
      return { ...m, photoUri: photo.exists ? `data:image/jpeg;base64,${await photo.base64()}` : undefined };
    }),
  );
  const target = new File(Paths.cache, `pillpal-backup-${dateKey(new Date())}.json`);
  if (!target.exists) await target.create();
  await target.write(serializeBackup({ ...data, medicines }));
  await Sharing.shareAsync(target.uri, { mimeType: 'application/json', UTI: 'public.json' });
}

/** Returns null if the user cancels. */
export async function pickBackupFile(): Promise<Data | null> {
  const result = await DocumentPicker.getDocumentAsync({ type: 'application/json', copyToCacheDirectory: true });
  if (result.canceled) return null;
  const data = parseBackup(await new File(result.assets[0].uri).text());
  const folder = new Directory(Paths.document, 'pills');
  folder.create({ idempotent: true, intermediates: true });
  const medicines = await Promise.all(
    data.medicines.map(async (m, index) => {
      const base64 = m.photoUri?.match(/^data:image\/[a-z]+;base64,(.*)$/)?.[1];
      if (!base64) return m;
      const photo = new File(folder, `restored-${Date.now()}-${index}.jpg`);
      await photo.create();
      await photo.write(base64, { encoding: 'base64' });
      return { ...m, photoUri: photo.uri };
    }),
  );
  return { ...data, medicines };
}

/** Copying a backup to the clipboard is only needed on the web, to carry data to a new Home Screen icon. */
export const canCopyBackup = false;

export async function copyBackupText(_data: Data): Promise<void> {}

export async function readBackupText(): Promise<Data> {
  throw new Error('此裝置不支援。');
}
