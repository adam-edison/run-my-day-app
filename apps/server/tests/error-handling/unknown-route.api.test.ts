import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { createTestApp } from '../_fixtures/test-app.container';

describe('unknown API route', () => {
  describe('when a REST client asks for a path that does not exist', () => {
    it('answers a JSON 404', async () => {
      const app = createTestApp();
      const response = await request(app).get('/api/nope');

      expect({ status: response.status, body: response.body }).toEqual({
        status: 404,
        body: { error: 'Not found' },
      });
    });
  });

  describe('when an RPC client calls a procedure that does not exist', () => {
    it('answers a JSON 404', async () => {
      const app = createTestApp();
      const response = await request(app).post('/rpc/nope').send({ json: {} });

      expect({ status: response.status, body: response.body }).toEqual({
        status: 404,
        body: { error: 'Not found' },
      });
    });
  });
});
