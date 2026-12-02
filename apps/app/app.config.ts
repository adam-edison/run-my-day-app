import type { ExpoConfig } from 'expo/config';

import rootPackage from '../../package.json';

const config: ExpoConfig = {
  name: 'Run My Day',
  slug: 'run-my-day',
  scheme: 'runmyday',
  version: rootPackage.version,
  userInterfaceStyle: 'light',
  android: { package: 'com.adamedison.runmyday' },
  ios: { bundleIdentifier: 'com.adamedison.runmyday' },
  web: { output: 'single' },
  plugins: ['expo-router', 'expo-status-bar'],
};

export default config;
