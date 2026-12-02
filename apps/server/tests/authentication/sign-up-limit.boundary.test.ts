import { randomUUID } from 'node:crypto';

import type { Express } from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { createApp } from '../../src/app';
import { createDatabaseAppContainer } from '../_fixtures/database-app-container';
import { readDatabaseConfig } from '../_fixtures/database/test-database';

const SIGN_UPS_PER_HOUR = 3;

function createAppWithSignUpLimit(): Express {
  const config = readDatabaseConfig();
  const authentication = { ...config.authentication, signUpsPerHour: SIGN_UPS_PER_HOUR };
  const appContainer = createDatabaseAppContainer({ ...config, authentication });
  return createApp(appContainer);
}

interface SignUpInput {
  app: Express;
  headers: Record<string, string>;
}

function sendSignUp({ app, headers }: SignUpInput) {
  const email = `ada-${randomUUID()}@example.com`;
  const signUp = { name: 'Ada', email, password: 'a-long-test-password' };
  return request(app).post('/api/auth/sign-up/email').set(headers).send(signUp);
}

async function sendSignUps(count: number, signUpInput: SignUpInput): Promise<void> {
  const signUps = Array.from({ length: count }, () => sendSignUp(signUpInput));
  await Promise.all(signUps);
}

describe('with a limit of 3 sign-ups per hour from one address', () => {
  it('accepts the 3rd sign-up', async () => {
    const app = createAppWithSignUpLimit();
    const headers = { 'X-Forwarded-For': '203.0.113.10' };
    await sendSignUps(2, { app, headers });
    const signUp = await sendSignUp({ app, headers });
    expect(signUp.status).toBe(200);
  });

  it('answers 429 to the 4th sign-up', async () => {
    const app = createAppWithSignUpLimit();
    const headers = { 'X-Forwarded-For': '203.0.113.11' };
    await sendSignUps(3, { app, headers });
    const signUp = await sendSignUp({ app, headers });
    expect(signUp.status).toBe(429);
  });

  it('accepts a sign-up from another address', async () => {
    const app = createAppWithSignUpLimit();
    await sendSignUps(3, { app, headers: { 'X-Forwarded-For': '203.0.113.12' } });
    const signUp = await sendSignUp({ app, headers: { 'X-Forwarded-For': '203.0.113.13' } });
    expect(signUp.status).toBe(200);
  });
});

describe('when a client sends its own client address header', () => {
  it('answers 429 to the 4th sign-up', async () => {
    const app = createAppWithSignUpLimit();
    const forwardedFor = { 'X-Forwarded-For': '203.0.113.14' };
    await sendSignUps(3, { app, headers: forwardedFor });
    const fakedAddress = { ...forwardedFor, 'x-run-my-day-client-address': '198.51.100.1' };
    const signUp = await sendSignUp({ app, headers: fakedAddress });
    expect(signUp.status).toBe(429);
  });
});
