import { randomUUID } from 'node:crypto';

import type { Express } from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { createApp } from '../../src/app';
import { createDatabaseAppContainer } from '../_fixtures/database-app-container';

const SIGN_UP_PATH = '/api/auth/sign-up/email';

function createSignUp() {
  const email = `ada-${randomUUID()}@example.com`;
  return { name: 'Ada', email, password: 'a-long-test-password' };
}

function createDatabaseApp(): Express {
  const appContainer = createDatabaseAppContainer();
  return createApp(appContainer);
}

function sendSignUpFromOrigin(app: Express, origin: string) {
  const signUp = createSignUp();
  return request(app).post(SIGN_UP_PATH).set('Origin', origin).send(signUp);
}

describe('when a user signs up with email and password', () => {
  it('signs the user in with the cookie', async () => {
    const appContainer = createDatabaseAppContainer();
    const app = createApp(appContainer);
    const signUp = createSignUp();
    const response = await request(app).post(SIGN_UP_PATH).send(signUp);
    const cookie = response.headers['set-cookie'];
    const { authenticationClient } = appContainer.cradle;
    const signedInUser = await authenticationClient.findSignedInUserOrThrow({ cookie });
    expect(signedInUser).toEqual({ id: response.body.user.id });
  });
});

describe('when a password has 15 characters', () => {
  it('refuses the sign-up', async () => {
    const app = createDatabaseApp();
    const signUp = { ...createSignUp(), password: 'x'.repeat(15) };
    const response = await request(app).post(SIGN_UP_PATH).send(signUp);
    expect(response.body).toMatchObject({ message: 'Password too short' });
  });
});

describe('when a password has 16 characters', () => {
  it('accepts the sign-up', async () => {
    const app = createDatabaseApp();
    const signUp = { ...createSignUp(), password: 'x'.repeat(16) };
    const response = await request(app).post(SIGN_UP_PATH).send(signUp);
    expect(response.status).toBe(200);
  });
});

describe('when a sign-up comes from the BETTER_AUTH_URL origin', () => {
  it('accepts the sign-up', async () => {
    const app = createDatabaseApp();
    const response = await sendSignUpFromOrigin(app, 'http://localhost:3100');
    expect(response.status).toBe(200);
  });
});

describe('when a sign-up comes from another origin', () => {
  it('refuses the sign-up', async () => {
    const app = createDatabaseApp();
    const response = await sendSignUpFromOrigin(app, 'https://attacker.example');
    expect(response.status).toBe(403);
  });
});
