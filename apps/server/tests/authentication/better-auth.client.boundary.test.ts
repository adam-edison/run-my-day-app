import { randomUUID } from 'node:crypto';

import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { createApp } from '../../src/app';
import { createDatabaseAppContainer } from '../_fixtures/database-app-container';

describe('when a user signs up with email and password', () => {
  it('signs the user in with the cookie', async () => {
    const appContainer = createDatabaseAppContainer();
    const app = createApp(appContainer);
    const email = `ada-${randomUUID()}@example.com`;
    const signUp = { name: 'Ada', email, password: 'a-long-test-password' };
    const response = await request(app).post('/api/auth/sign-up/email').send(signUp);
    const cookie = response.headers['set-cookie'];
    const { authenticationClient } = appContainer.cradle;
    const signedInUser = await authenticationClient.findSignedInUserOrThrow({ cookie });
    expect(signedInUser).toEqual({ id: response.body.user.id });
  });
});
