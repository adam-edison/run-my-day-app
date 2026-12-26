import { type Href, router } from 'expo-router';
import { Platform } from 'react-native';

export function goBackOr(fallback: Href): void {
  if (router.canGoBack()) {
    router.back();
    return;
  }

  router.replace(fallback);
}

export function goBackInBrowserOr(fallback: Href): void {
  const browserHistory = Platform.OS === 'web' ? globalThis.history : null;

  if (!router.canGoBack() && browserHistory !== null && browserHistory.length > 1) {
    browserHistory.back();
    return;
  }

  goBackOr(fallback);
}
