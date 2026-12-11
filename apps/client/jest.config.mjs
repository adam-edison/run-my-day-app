const LOCAL_TIMEOUT_MILLISECONDS = 1000;
const CI_TIMEOUT_MILLISECONDS = 5000;
const CI_SETTINGS = { testTimeout: CI_TIMEOUT_MILLISECONDS, maxWorkers: 1 };
const LOCAL_SETTINGS = { testTimeout: LOCAL_TIMEOUT_MILLISECONDS };

export default {
  preset: 'jest-expo',
  testMatch: ['<rootDir>/tests/**/*.component.test.tsx'],
  setupFilesAfterEnv: ['<rootDir>/tests/_setup/load-react-native.ts'],
  moduleNameMapper: {
    '^lucide-react-native/icons/(.*)$':
      '<rootDir>/../../node_modules/lucide-react-native/dist/cjs/icons/$1.js',
    '^react-native-sortables$': '<rootDir>/tests/_fakes/sortable/sortable.fake.tsx',
  },
  ...(process.env.CI ? CI_SETTINGS : LOCAL_SETTINGS),
};
