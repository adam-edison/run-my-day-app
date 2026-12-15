import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';

import { createTestApp } from '../_fixtures/test-app.container';

vi.mock('@run-my-day/core/contract-version', async importOriginal => {
  const contract = await importOriginal<typeof import('@run-my-day/core/contract-version')>();
  return { ...contract, CONTRACT_VERSION: '2.3.1' };
});

describe('lowest supported contract version header', () => {
  describe('with a server contract version of 2.3.1', () => {
    it('reports 2.0.0 on an API response', async () => {
      const app = createTestApp();
      const response = await request(app).get('/api/health');
      const lowestSupportedVersion = response.headers['x-lowest-supported-contract-version'];
      expect(lowestSupportedVersion).toBe('2.0.0');
    });

    it('reports 2.0.0 on an RPC response', async () => {
      const app = createTestApp();
      const response = await request(app).post('/rpc/health').send({ json: {} });
      const lowestSupportedVersion = response.headers['x-lowest-supported-contract-version'];
      expect(lowestSupportedVersion).toBe('2.0.0');
    });

    it('reports 2.0.0 on a not found response', async () => {
      const app = createTestApp();
      const response = await request(app).get('/api/unknown-path');
      const lowestSupportedVersion = response.headers['x-lowest-supported-contract-version'];
      expect(lowestSupportedVersion).toBe('2.0.0');
    });

    it('reports 2.0.0 on an auth response', async () => {
      const app = createTestApp();
      const response = await request(app).get('/api/auth/get-session');
      const lowestSupportedVersion = response.headers['x-lowest-supported-contract-version'];
      expect(lowestSupportedVersion).toBe('2.0.0');
    });
  });
});
