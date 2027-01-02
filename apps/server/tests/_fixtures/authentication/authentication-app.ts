import { randomUUID } from 'node:crypto';

import { asClass, asValue } from 'awilix';
import { applySetCookies } from 'better-auth/cookies';
import type { Express } from 'express';
import request, { type Response } from 'supertest';
import { inject } from 'vitest';

import type { AppConfig } from '../../../src/app-config.domain';
import type { AuthenticationClientInterface } from '../../../src/authentication/authentication.domain';
import { SignedInHealthApiRouter } from '../api/signed-in-health-api-router';
import { toDatabaseTestConfig } from '../server-config';
import { createDatabaseAppContainer, createTestAppContainer } from '../test-app.container';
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

export function createAuthenticationApp(changedConfig: Partial<AppConfig> = {}): Express {
  const appContainer = createDatabaseAppContainer(changedConfig);
  appContainer.register({ apiRouter: asClass(SignedInHealthApiRouter).singleton() });
  return appContainer.cradle.appRouter.createApp();
}

export function createSignedInHealthTestApp(authenticationClient: AuthenticationClientInterface) {
  const { appContainer, databaseClient } = createTestAppContainer();
  appContainer.register({
    apiRouter: asClass(SignedInHealthApiRouter).singleton(),
    authenticationClient: asValue(authenticationClient),
  });
  const app = appContainer.cradle.appRouter.createApp();
  return { app, databaseClient };
}

export function createAppWithSignUpLimit(signUpsPerHour: number): Express {
  const databaseConfig = toDatabaseTestConfig(inject('databaseSettings'));
  const authentication = { ...databaseConfig.authentication, signUpsPerHour };
  return createAuthenticationApp({ authentication });
}

export function createAppThatNeedsInvitationCode(signUpsPerHour = 10): Express {
  const databaseConfig = toDatabaseTestConfig(inject('databaseSettings'));
  const authentication = {
    ...databaseConfig.authentication,
    signUpsPerHour,
    isInvitationCodeRequired: true,
  };
  return createAuthenticationApp({ authentication });
}

export function createAppWithTrustedOrigin(trustedOrigin: string): Express {
  const databaseConfig = toDatabaseTestConfig(inject('databaseSettings'));
  const authentication = { ...databaseConfig.authentication, trustedOrigins: [trustedOrigin] };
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

export async function signUpWithCode(
  signUpRequest: SignUpRequest,
  invitationCode: string
): Promise<number> {
  const response = await sendSignUp(signUpRequest, { ...createSignUp(), invitationCode });
  return response.status;
}

export async function signUpAgent(app: Express, address: string) {
  const session = await sendSignUp({ app, headers: { 'X-Forwarded-For': address } });
  const cookie = readSessionCookie(session);
  return request.agent(app).set({ 'X-CSRF-Token': 'orpc', Cookie: cookie });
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
  const headers = new Headers();
  applySetCookies(headers, setCookieHeaders);
  return headers.get('Cookie') ?? '';
}
