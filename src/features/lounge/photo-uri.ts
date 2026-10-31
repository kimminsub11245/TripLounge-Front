import Constants from 'expo-constants';
import { Platform } from 'react-native';

const configured = process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, '');
const devHost = Constants.expoConfig?.hostUri?.split(':')[0];
const apiUrl =
  configured ||
  (Platform.OS === 'web'
    ? 'http://localhost:3001'
    : devHost && !devHost.includes('exp.direct')
      ? `http://${devHost}:3001`
      : '');
// Keep legacy /uploads/ photo links readable.
export function photoUri(uri: string) {
  return uri.startsWith('/uploads/') ? apiUrl + uri : uri;
}
