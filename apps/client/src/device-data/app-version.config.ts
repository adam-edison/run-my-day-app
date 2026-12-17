import Constants from 'expo-constants';

export function readAppVersion(): string {
  return Constants.expoConfig?.version ?? '';
}
