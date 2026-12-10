import { asClass } from 'awilix';
import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { BetterAuthClient } from '../../src/authentication/better-auth.client';
import { TEST_CONFIG } from '../_fixtures/server-config';
import { createTestAppContainer } from '../_fixtures/test-app.container';

describe('Better Auth errors', () => {
  describe('when a sign-up cannot reach the database', () => {
    it('answers 500 and logs the error through the server logger', async () => {
      const database = {
        ...TEST_CONFIG.database,
        authUrl: 'postgres://run_my_day_auth:auth-password@127.0.0.1:1/run_my_day',
      };
      const { appContainer, loggerClient } = createTestAppContainer({ ...TEST_CONFIG, database });
      appContainer.register({ authenticationClient: asClass(BetterAuthClient).singleton() });
      const app = appContainer.cradle.appRouter.createApp();
      const response = await request(app)
        .post('/api/auth/sign-up/email')
        .set('Origin', 'http://localhost:3100')
        .send({ name: 'Ada', email: 'ada@example.com', password: 'a-long-test-password' });
      const errorLines = loggerClient.lines.filter(line => line.level === 'error');
      expect({
        status: response.status,
        errorMessages: errorLines.map(line => line.message),
      }).toEqual({ status: 500, errorMessages: ['Better Auth request failed'] });
      await appContainer.dispose();
    });
  });
});
