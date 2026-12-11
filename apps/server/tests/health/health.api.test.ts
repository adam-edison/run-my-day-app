import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { TEST_CONFIG } from '../_fixtures/server-config';
import { createTestApp } from '../_fixtures/test-app.container';

describe('health API', () => {
  describe('when a REST client asks for health', () => {
    it('reports ok with the server version', async () => {
      const app = createTestApp();
      const response = await request(app).get('/api/health');

      expect({ status: response.status, body: response.body }).toEqual({
        status: 200,
        body: { status: 'ok', version: TEST_CONFIG.version },
      });
    });
  });

  describe('when an RPC client asks for health', () => {
    it('reports ok with the server version', async () => {
      const app = createTestApp();
      const response = await request(app).post('/rpc/health').send({ json: {} });

      expect({ status: response.status, body: response.body }).toEqual({
        status: 200,
        body: { json: { status: 'ok', version: TEST_CONFIG.version } },
      });
    });
  });

  describe('when a health request has an unknown query field', () => {
    it('answers 400', async () => {
      const app = createTestApp();
      const response = await request(app).get('/api/health?extra=1');

      expect(response.status).toBe(400);
    });
  });
});
