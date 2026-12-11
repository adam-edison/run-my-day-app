import { describe, expect, it } from 'vitest';

import {
  listInvalidTailscaleSettings,
  readTailscaleSettings,
} from '../_fixtures/tailscale-settings';

describe('Tailscale settings', () => {
  describe('in dev with a Tailscale host in worktree 2', () => {
    it('uses HTTPS port 4243 for the share', () => {
      const settings = readTailscaleSettings({
        DOPPLER_ENVIRONMENT: 'dev',
        WORKTREE: '2',
        TAILSCALE_HOST: 'my-machine.my-tailnet.ts.net',
      });

      expect(settings).toEqual({
        TAILSCALE_HOST: 'my-machine.my-tailnet.ts.net',
        TAILSCALE_HTTPS_PORT: 4243,
      });
    });
  });

  describe('in dev without a Tailscale host', () => {
    it('reports the Tailscale host and the HTTPS port as invalid', () => {
      const invalidKeys = listInvalidTailscaleSettings({ DOPPLER_ENVIRONMENT: 'dev' });

      expect(invalidKeys).toEqual(['TAILSCALE_HOST', 'TAILSCALE_HTTPS_PORT']);
    });
  });

  describe('in prd without a Tailscale host', () => {
    it('loads without either Tailscale setting', () => {
      const settings = readTailscaleSettings({ DOPPLER_ENVIRONMENT: 'prd' });

      expect(settings).toEqual({});
    });
  });

  describe('in prd with a Tailscale host and no HTTPS port', () => {
    it('reports the HTTPS port as invalid', () => {
      const invalidKeys = listInvalidTailscaleSettings({
        DOPPLER_ENVIRONMENT: 'prd',
        TAILSCALE_HOST: 'my-machine.my-tailnet.ts.net',
      });

      expect(invalidKeys).toEqual(['TAILSCALE_HTTPS_PORT']);
    });
  });
});
