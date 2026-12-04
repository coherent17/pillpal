export async function shareText(message: string): Promise<string> {
  if (navigator.share) {
    try {
      await navigator.share({ text: message });
      return '';
    } catch (e) {
      if (e instanceof Error && e.name === 'AbortError') return '';
    }
  }
  await navigator.clipboard.writeText(message);
  return '已複製，可以貼到 LINE 傳給家人。';
}
