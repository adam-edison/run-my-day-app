const LOCAL_TIMEOUT_MILLISECONDS = 1000;
const CI_TIMEOUT_MILLISECONDS = 5000;

export default {
  preset: 'jest-expo',
  testMatch: ['<rootDir>/tests/**/*.component.test.tsx'],
  testTimeout: process.env.CI ? CI_TIMEOUT_MILLISECONDS : LOCAL_TIMEOUT_MILLISECONDS,
};
