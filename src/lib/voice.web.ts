// Web: the recording is stored in the browser as a data URL.
export async function keepVoice(uri: string): Promise<string> {
  const blob = await (await fetch(uri)).blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error('無法儲存錄音。'));
    reader.readAsDataURL(blob);
  });
}

export const voiceSource = (stored: string): string => stored;

export function forgetVoice(_stored: string): void {}
