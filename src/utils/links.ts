import { Alert, Linking } from 'react-native';

/** Opens a web or app link, and tells the person if the phone could not open it. */
export function openLink(url?: string | null): void {
  if (!url) return;
  Linking.openURL(url).catch(() => Alert.alert('Could not open the link', url));
}
