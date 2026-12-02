import { Stack } from 'expo-router';

import { installServiceWorker } from '../service-worker/install-service-worker';

installServiceWorker();

export default function RootLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
