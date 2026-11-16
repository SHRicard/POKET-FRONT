import * as Clipboard from 'expo-clipboard';
import { Share } from 'react-native';

/** Opens the system share sheet with plain text (markdown exports, summaries...). */
export async function shareText(text: string, title?: string): Promise<void> {
  await Share.share({ message: text, title });
}

export async function copyText(text: string): Promise<void> {
  await Clipboard.setStringAsync(text);
}
