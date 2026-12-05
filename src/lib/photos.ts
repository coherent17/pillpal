import { Directory, File, Paths } from 'expo-file-system';
import type { ImagePickerAsset } from 'expo-image-picker';

import { relocatePhoto } from './photoPath';

/** The address to show a saved photo from. */
export const photoSource = (uri: string): string => relocatePhoto(uri, Paths.document.uri);

/** Copies the picked image out of the temporary cache so it is not lost. */
export async function keepPhoto(asset: ImagePickerAsset): Promise<string> {
  const folder = new Directory(Paths.document, 'pills');
  folder.create({ idempotent: true, intermediates: true });
  const target = new File(folder, `${Date.now()}.jpg`);
  await new File(asset.uri).copy(target);
  return target.uri;
}
