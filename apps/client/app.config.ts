import type { ExpoConfig } from 'expo/config';

import rootPackage from '../../package.json';

const config: ExpoConfig = {
  name: 'Run My Day',
  slug: 'run-my-day',
  version: rootPackage.version,
  platforms: ['web'],
  updates: { enabled: false },
  web: { output: 'single' },
  plugins: ['expo-router'],
};

export default config;
