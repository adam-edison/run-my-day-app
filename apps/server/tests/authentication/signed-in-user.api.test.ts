import request from 'supertest';
import { describe, expect, it } from 'vitest';

import {
  AuthenticationClientFake,
  SignedInAuthenticationClientFake,
} from '../_fakes/authentication/authentication-client.fake';
import { TEST_CONFIG } from '../_fixtures/server-config';
import { createSignedInHealthTestApp } from '../_fixtures/authentication/authentication-app';

describe('signed-in API calls', () => {
  describe('when a call without a session reaches a signed-in procedure', () => {
    it('refuses the call with 401 and opens no transaction', async () => {
      const { app, databaseClient } = createSignedInHealthTestApp(new AuthenticationClientFake());
      const response = await request(app)
        .post('/rpc/health')
        .set('X-CSRF-Token', 'orpc')
        .send({ json: {} });

      expect({ status: response.status, userIds: databaseClient.userIds }).toEqual({
        status: 401,
        userIds: [],
      });
    });
  });

  describe('when a call with a session reaches a signed-in procedure', () => {
    it('runs the procedure as the signed-in user', async () => {
      const signedInUser = { id: '0b7a3c52-1e4f-4f7e-9d0b-6d2f6f0f6a11' };
      const authenticationClient = new SignedInAuthenticationClientFake(signedInUser);
      const { app, databaseClient } = createSignedInHealthTestApp(authenticationClient);

      const response = await request(app)
        .post('/rpc/health')
        .set('X-CSRF-Token', 'orpc')
        .send({ json: {} });

      expect({ body: response.body, userIds: databaseClient.userIds }).toEqual({
        body: { json: { status: 'ok', version: TEST_CONFIG.version } },
        userIds: ['0b7a3c52-1e4f-4f7e-9d0b-6d2f6f0f6a11'],
      });
    });
  });

  describe('when a call with a session has no X-CSRF-Token header', () => {
    it('refuses the call with 403 and opens no transaction', async () => {
      const signedInUser = { id: '0b7a3c52-1e4f-4f7e-9d0b-6d2f6f0f6a11' };
      const authenticationClient = new SignedInAuthenticationClientFake(signedInUser);
      const { app, databaseClient } = createSignedInHealthTestApp(authenticationClient);

      const response = await request(app).post('/rpc/health').send({ json: {} });

      expect({ status: response.status, userIds: databaseClient.userIds }).toEqual({
        status: 403,
        userIds: [],
      });
    });
  });

  describe('when a REST call with a session has no X-CSRF-Token header', () => {
    it('refuses the call with 403', async () => {
      const signedInUser = { id: '0b7a3c52-1e4f-4f7e-9d0b-6d2f6f0f6a11' };
      const authenticationClient = new SignedInAuthenticationClientFake(signedInUser);
      const { app } = createSignedInHealthTestApp(authenticationClient);

      const response = await request(app).get('/api/health');

      expect(response.status).toBe(403);
    });
  });
});
