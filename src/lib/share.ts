import { Share } from 'react-native';

/** Opens the system share sheet. Returns a message for the user, if one is needed. */
export async function shareText(message: string): Promise<string> {
  await Share.share({ message });
  return '';
}
