import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { TEST_CONFIG } from '../_fixtures/server-config';
import { createTestApp } from '../_fixtures/test-app-container';

const healthReport = { status: 'ok', version: TEST_CONFIG.version };

describe('when a REST client asks for health', () => {
  it('reports ok with the server version', async () => {
    const app = createTestApp();
    const response = await request(app).get('/api/health');
    expect({ status: response.status, body: response.body }).toEqual({
      status: 200,
      body: healthReport,
    });
  });
});

describe('when the app asks for health over RPC', () => {
  it('reports ok with the server version', async () => {
    const app = createTestApp();
    const response = await request(app).post('/rpc/health').send({ json: {} });
    expect({ status: response.status, body: response.body }).toEqual({
      status: 200,
      body: { json: healthReport },
    });
  });
});

describe('with a query field that the contract does not define', () => {
  it('answers 400', async () => {
    const app = createTestApp();
    const response = await request(app).get('/api/health?extra=1');
    expect(response.status).toBe(400);
  });
});

describe('with an API path that does not exist', () => {
  it('answers a JSON 404', async () => {
    const app = createTestApp();
    const response = await request(app).get('/api/nope');
    expect({ status: response.status, body: response.body }).toEqual({
      status: 404,
      body: { error: 'Not found' },
    });
  });
});
