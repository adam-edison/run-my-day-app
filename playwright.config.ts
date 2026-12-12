import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  forbidOnly: Boolean(process.env.CI),
  workers: 1,
  reporter: 'list',
  projects: [
    { name: 'chromium', testMatch: '**/*.e2e.test.ts', use: devices['Desktop Chrome'] },
    { name: 'android', testMatch: '**/*.android.test.ts', timeout: 180_000 },
  ],
});
