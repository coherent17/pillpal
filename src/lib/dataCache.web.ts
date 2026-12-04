// The drug list is too large for localStorage, so it goes in the browser's Cache storage.
const STORE = 'pillpal';
const KEY = 'https://coherent17.github.io/pillpal/saved-drugs';

export async function readSavedData(): Promise<string | null> {
  const response = await (await caches.open(STORE)).match(KEY);
  return response ? response.text() : null;
}

export async function writeSavedData(text: string): Promise<void> {
  await (await caches.open(STORE)).put(KEY, new Response(text));
}
