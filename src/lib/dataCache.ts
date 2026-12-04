import { File, Paths } from 'expo-file-system';

const file = () => new File(Paths.document, 'tw-drugs.json');

export async function readSavedData(): Promise<string | null> {
  const saved = file();
  return saved.exists ? await saved.text() : null;
}

export async function writeSavedData(text: string): Promise<void> {
  const target = file();
  if (!target.exists) await target.create();
  await target.write(text);
}
