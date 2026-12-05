// Android and iOS: the recording is kept as a file in the app's own folder.
import { Directory, File, Paths } from 'expo-file-system';

const folder = () => new Directory(Paths.document, 'voice');

/** Copies a new recording out of the temporary cache. Only the file name is saved: the folder can move when the app is updated. */
export async function keepVoice(uri: string): Promise<string> {
  folder().create({ idempotent: true, intermediates: true });
  const name = `${Date.now()}.m4a`;
  await new File(uri).copy(new File(folder(), name));
  return name;
}

export const voiceSource = (stored: string): string => new File(folder(), stored).uri;

export function forgetVoice(stored: string): void {
  const file = new File(folder(), stored);
  if (file.exists) file.delete();
}
