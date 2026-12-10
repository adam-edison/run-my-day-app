import { randomUUID } from 'node:crypto';

import { asClass } from 'awilix';
import type { Express } from 'express';
import request, { type Response } from 'supertest';
import { inject, onTestFinished } from 'vitest';

import type { AppConfig } from '../../../src/app-config.domain';
import { createAppContainer, type AppContainer } from '../../../src/app.container';
import { LoggerClientFake } from '../../_fakes/logging/logger-client.fake';
import { SignedInHealthApiRouter } from '../api/signed-in-health-api-router';
import { toDatabaseTestConfig } from '../server-config';
import type {
  CookieRequest,
  SignInRequest,
  SignOutRequest,
  SignUp,
  SignUpRequest,
} from './authentication.domain';

const SERVER_ORIGIN = 'http://localhost:3100';

const SIGN_UP_PATH = '/api/auth/sign-up/email';
const SIGN_IN_PATH = '/api/auth/sign-in/email';
const SIGN_OUT_PATH = '/api/auth/sign-out';

export function createDatabaseApp(): Express {
  const appContainer = createDatabaseAppContainer({});
  return appContainer.cradle.appRouter.createApp();
}

export function createAuthenticationApp(changedConfig: Partial<AppConfig> = {}): Express {
  const appContainer = createDatabaseAppContainer(changedConfig);
  appContainer.register({ apiRouter: asClass(SignedInHealthApiRouter).singleton() });
  return appContainer.cradle.appRouter.createApp();
}

export function createAppWithSignUpLimit(signUpsPerHour: number): Express {
  const databaseConfig = toDatabaseTestConfig(inject('databaseSettings'));
  const authentication = { ...databaseConfig.authentication, signUpsPerHour };
  return createAuthenticationApp({ authentication });
}

export function createSignUp(): SignUp {
  const email = `ada-${randomUUID()}@example.com`;
  return { name: 'Ada', email, password: 'a-long-test-password' };
}

export function sendSignUp({ app, headers }: SignUpRequest, signUp: SignUp = createSignUp()) {
  return request(app)
    .post(SIGN_UP_PATH)
    .set({ Origin: SERVER_ORIGIN, ...headers })
    .send(signUp);
}

export async function sendSignUps(count: number, signUpRequest: SignUpRequest): Promise<void> {
  const signUps = Array.from({ length: count }, () => sendSignUp(signUpRequest));
  await Promise.all(signUps);
}

export function sendSignIn({ app, headers, email, password }: SignInRequest) {
  return request(app)
    .post(SIGN_IN_PATH)
    .set({ Origin: SERVER_ORIGIN, ...headers })
    .send({ email, password });
}

export function sendSignOut({ app, cookie, origin }: SignOutRequest) {
  return request(app).post(SIGN_OUT_PATH).set({ Origin: origin, Cookie: cookie });
}

export function sendSignedInCall({ app, cookie }: CookieRequest) {
  return request(app)
    .post('/rpc/health')
    .set({ 'X-CSRF-Token': 'orpc', Cookie: cookie })
    .send({ json: {} });
}

export function readSessionCookie(response: Response): string {
  const setCookieHeaders = response.get('Set-Cookie') ?? [];
  const cookiePairs = setCookieHeaders.map(setCookie => setCookie.split(';')[0]);
  return cookiePairs.join('; ');
}

function createDatabaseAppContainer(changedConfig: Partial<AppConfig>): AppContainer {
  const databaseConfig = toDatabaseTestConfig(inject('databaseSettings'));
  const appContainer = createAppContainer({ ...databaseConfig, ...changedConfig });
  appContainer.register({ loggerClient: asClass(LoggerClientFake).singleton() });
  onTestFinished(() => appContainer.dispose());
  return appContainer;
}
