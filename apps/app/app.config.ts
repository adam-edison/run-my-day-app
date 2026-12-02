import type { ExpoConfig } from 'expo/config';

import rootPackage from '../../package.json';

const config: ExpoConfig = {
  name: 'Run My Day',
  slug: 'run-my-day',
  scheme: 'runmyday',
  version: rootPackage.version,
  userInterfaceStyle: 'light',
  android: { package: 'app.runmyday' },
  ios: { bundleIdentifier: 'app.runmyday' },
  web: { output: 'single' },
  plugins: ['expo-router', 'expo-status-bar'],
};

export default config;
