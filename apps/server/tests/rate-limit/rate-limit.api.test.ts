import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { TEST_CONFIG } from '../_fixtures/server-config';
import { createTestApp } from '../_fixtures/test-app-container';

const twoRequestConfig = {
  ...TEST_CONFIG,
  rateLimit: { windowMilliseconds: 60_000, requestsPerWindow: 2 },
};

describe('when a client goes over the request limit', () => {
  it('answers 429 after the limit', async () => {
    const app = createTestApp(twoRequestConfig);
    const first = await request(app).get('/api/health');
    const second = await request(app).post('/rpc/health').send({ json: {} });
    const third = await request(app).get('/api/health');
    const statuses = [first.status, second.status, third.status];
    expect(statuses).toEqual([200, 200, 429]);
  });
});
