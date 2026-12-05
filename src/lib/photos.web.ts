import type { ImagePickerAsset } from 'expo-image-picker';

export const photoSource = (uri: string): string => uri;

/** Shrinks the image so it fits in browser storage. */
export function keepPhoto(asset: ImagePickerAsset): Promise<string> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      const scale = Math.min(1, 400 / Math.max(image.width, image.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(image.width * scale);
      canvas.height = Math.round(image.height * scale);
      canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL('image/jpeg', 0.7));
    };
    image.onerror = () => reject(new Error('無法讀取這張圖片。'));
    image.src = asset.uri;
  });
}
