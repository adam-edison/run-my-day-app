import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { TEST_CONFIG } from '../_fixtures/server-config';
import { createTestApp } from '../_fixtures/test-app.container';

describe('rate limit', () => {
  describe('when one client sends a REST call, an RPC call, and a third call within a limit of two', () => {
    it('answers a JSON 429 to the third call', async () => {
      const app = createTestApp({
        ...TEST_CONFIG,
        rateLimit: { windowMilliseconds: 60_000, requestsPerWindow: 2 },
      });
      const first = await request(app).get('/api/health');
      const second = await request(app).post('/rpc/health').send({ json: {} });
      const third = await request(app).get('/api/health');
      const statuses = [first.status, second.status, third.status];

      expect({ statuses, thirdBody: third.body }).toEqual({
        statuses: [200, 200, 429],
        thirdBody: { error: 'Too many requests' },
      });
    });
  });

  describe('when a proxy forwards requests from two addresses and one has used up the limit', () => {
    it('accepts a request from the other address', async () => {
      const app = createTestApp({
        ...TEST_CONFIG,
        rateLimit: { windowMilliseconds: 60_000, requestsPerWindow: 2 },
      });
      const first = await request(app).get('/api/health').set('X-Forwarded-For', '203.0.113.1');
      const second = await request(app).get('/api/health').set('X-Forwarded-For', '203.0.113.1');
      const other = await request(app).get('/api/health').set('X-Forwarded-For', '203.0.113.2');
      const statuses = [first.status, second.status, other.status];

      expect(statuses).toEqual([200, 200, 200]);
    });
  });
});
