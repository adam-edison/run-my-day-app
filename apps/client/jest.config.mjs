const LOCAL_TIMEOUT_MILLISECONDS = 1000;
const CI_TIMEOUT_MILLISECONDS = 5000;
const CI_SETTINGS = { testTimeout: CI_TIMEOUT_MILLISECONDS, maxWorkers: 1 };
const LOCAL_SETTINGS = { testTimeout: LOCAL_TIMEOUT_MILLISECONDS, maxWorkers: '50%' };

export default {
  preset: 'jest-expo',
  resolver: 'react-native-reanimated/jest/resolver',
  testMatch: ['<rootDir>/tests/**/*.component.test.tsx'],
  setupFiles: ['<rootDir>/tests/_setup/mock-worklets.ts', 'react-native-gesture-handler/jestSetup'],
  setupFilesAfterEnv: [
    '<rootDir>/tests/_setup/load-react-native.ts',
    '<rootDir>/tests/_setup/fail-on-console-output.ts',
  ],
  restoreMocks: true,
  transformIgnorePatterns: [
    '/node_modules/(?!(.pnpm|react-native|@react-native|@react-native-community|expo|@expo|@expo-google-fonts|react-navigation|@react-navigation|@sentry/react-native|native-base|standard-navigation|temporal-polyfill|temporal-utils))',
    '/node_modules/react-native-reanimated/plugin/',
    '/node_modules/@react-native/babel-preset/',
  ],
  moduleNameMapper: {
    '^lucide-react-native/icons/(.*)$':
      '<rootDir>/../../node_modules/lucide-react-native/dist/cjs/icons/$1.js',
    '^react-native-reanimated/mock$': '<rootDir>/tests/_fakes/reanimated/reanimated.fake.ts',
    '^react-native-sortables$': '<rootDir>/tests/_fakes/sortable/sortable.fake.tsx',
  },
  ...(process.env.CI ? CI_SETTINGS : LOCAL_SETTINGS),
};
