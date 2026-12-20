import { describe, expect, it } from 'vitest';

import { toAppConfig } from '../../src/app.config';

describe('app config with a Tailscale share', () => {
  describe('with a Tailscale host and HTTPS port', () => {
    it('trusts the Tailscale address of the share', () => {
      const config = toAppConfig({
        PORT: 3100,
        DATABASE_HOST: 'localhost',
        DATABASE_PORT: 5512,
        DATABASE_NAME: 'run_my_day',
        DATABASE_APP_USER: 'run_my_day_app',
        DATABASE_APP_PASSWORD: 'app-password',
        DATABASE_AUTH_USER: 'run_my_day_auth',
        DATABASE_AUTH_PASSWORD: 'auth-password',
        BETTER_AUTH_SECRET: 'test-secret-with-at-least-32-characters',
        BETTER_AUTH_URL: 'http://localhost:3100',
        AUTHENTICATION_SIGN_UPS_PER_HOUR: 10,
        CALENDAR_CHECK_MINUTES: 5,
        LOG_FORMAT: 'json',
        LOG_LEVEL: 'info',
        IMAGE_STORAGE_ENDPOINT: 'http://localhost:5610',
        IMAGE_STORAGE_REGION: 'garage',
        IMAGE_STORAGE_BUCKET: 'run-my-day-images',
        IMAGE_STORAGE_ACCESS_KEY_ID: 'GK0123456789abcdef01234567',
        IMAGE_STORAGE_SECRET_ACCESS_KEY: 'image-storage-secret',
        TAILSCALE_HOST: 'my-machine.my-tailnet.ts.net',
        TAILSCALE_HTTPS_PORT: 4143,
      });

      expect(config.authentication.trustedOrigins).toEqual([
        'https://my-machine.my-tailnet.ts.net:4143',
      ]);
    });
  });

  describe('with a Tailscale share on HTTPS port 443', () => {
    it('trusts the Tailscale address without a port, as a browser sends it', () => {
      const config = toAppConfig({
        PORT: 3100,
        DATABASE_HOST: 'localhost',
        DATABASE_PORT: 5512,
        DATABASE_NAME: 'run_my_day',
        DATABASE_APP_USER: 'run_my_day_app',
        DATABASE_APP_PASSWORD: 'app-password',
        DATABASE_AUTH_USER: 'run_my_day_auth',
        DATABASE_AUTH_PASSWORD: 'auth-password',
        BETTER_AUTH_SECRET: 'test-secret-with-at-least-32-characters',
        BETTER_AUTH_URL: 'http://localhost:3100',
        AUTHENTICATION_SIGN_UPS_PER_HOUR: 10,
        CALENDAR_CHECK_MINUTES: 5,
        LOG_FORMAT: 'json',
        LOG_LEVEL: 'info',
        IMAGE_STORAGE_ENDPOINT: 'http://localhost:5610',
        IMAGE_STORAGE_REGION: 'garage',
        IMAGE_STORAGE_BUCKET: 'run-my-day-images',
        IMAGE_STORAGE_ACCESS_KEY_ID: 'GK0123456789abcdef01234567',
        IMAGE_STORAGE_SECRET_ACCESS_KEY: 'image-storage-secret',
        TAILSCALE_HOST: 'my-machine.my-tailnet.ts.net',
        TAILSCALE_HTTPS_PORT: 443,
      });

      expect(config.authentication.trustedOrigins).toEqual([
        'https://my-machine.my-tailnet.ts.net',
      ]);
    });
  });
});
