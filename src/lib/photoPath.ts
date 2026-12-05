/**
 * iPhones move the app's folder when it is updated, so a saved photo path goes stale. This finds the
 * same file under the current folder. Web addresses and data URLs are returned unchanged.
 */
export function relocatePhoto(uri: string, documentUri: string): string {
  const name = uri.startsWith('file:') ? uri.match(/\/pills\/([^/]+)$/)?.[1] : undefined;
  return name ? `${documentUri.replace(/\/+$/, '')}/pills/${name}` : uri;
}
