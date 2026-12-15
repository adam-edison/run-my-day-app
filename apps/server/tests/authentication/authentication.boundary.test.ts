import { describe, expect, it } from 'vitest';

import { AuthenticationClient } from '../../../client/src/authentication/api/authentication.client';
import { BetterAuthClient } from '../../../client/src/authentication/api/better-auth.client';
import { ContractVersionCheckClient } from '../../../client/src/app-update/api/contract-version-check.client';
import { ServerConnectionClient } from '../../../client/src/server-connection/api/server-connection.client';
import { startHttpServer } from '../../../client/tests/_fixtures/http-server';
import {
  createAuthenticationApp,
  createSignUp,
  readSessionCookie,
  sendSignedInCall,
  sendSignIn,
  sendSignOut,
  sendSignUp,
} from '../_fixtures/authentication/authentication-app';
import { TEST_CONFIG } from '../_fixtures/server-config';

describe('sign-up, sign-in, and sign-out with Better Auth', () => {
  describe('when a user signs up with an email and a password', () => {
    it('accepts an API call with the session cookie of the sign-up', async () => {
      const app = createAuthenticationApp();
      const headers = { 'X-Forwarded-For': '203.0.113.30' };
      const signUp = await sendSignUp({ app, headers });
      const cookie = readSessionCookie(signUp);
      const call = await sendSignedInCall({ app, cookie });

      expect([signUp.status, call.status]).toEqual([200, 200]);
    });
  });

  describe('when a user signs in with the email and password of the sign-up', () => {
    it('accepts an API call with the session cookie of the sign-in', async () => {
      const app = createAuthenticationApp();
      const headers = { 'X-Forwarded-For': '203.0.113.31' };
      const signUp = createSignUp();
      await sendSignUp({ app, headers }, signUp);
      const signIn = await sendSignIn({ app, headers, ...signUp });
      const cookie = readSessionCookie(signIn);
      const call = await sendSignedInCall({ app, cookie });

      expect([signIn.status, call.status]).toEqual([200, 200]);
    });
  });

  describe('when a user signs in with a wrong password', () => {
    it('refuses the sign-in with 401', async () => {
      const app = createAuthenticationApp();
      const headers = { 'X-Forwarded-For': '203.0.113.32' };
      const signUp = createSignUp();
      await sendSignUp({ app, headers }, signUp);

      const signIn = await sendSignIn({
        app,
        headers,
        email: signUp.email,
        password: 'x'.repeat(16),
      });

      expect(signIn.status).toBe(401);
    });

    it('returns the wrong credentials reason to the client', async function () {
      const app = createAuthenticationApp();
      const account = createSignUp();
      const signUp = await sendSignUp(
        { app, headers: { 'X-Forwarded-For': '203.0.113.32' } },
        account
      );

      expect(signUp.status).toBe(200);

      const serverOrigin = await startHttpServer((request, response) => {
        request.headers.origin = new URL(TEST_CONFIG.authentication.baseUrl).origin;
        app(request, response);
      });

      const serverConnection = new ServerConnectionClient({
        serverOrigin,
        requestTimeoutMilliseconds: 10_000,
        contractVersionCheck: new ContractVersionCheckClient(),
      });

      const betterAuth = new BetterAuthClient({ serverConnection });
      const authentication = new AuthenticationClient({ betterAuth });

      await expect(
        authentication.signIn({ email: account.email, password: 'a-wrong-password' })
      ).resolves.toEqual({ type: 'refused', reason: 'wrongCredentials' });
    });
  });

  describe('when a user signs out', () => {
    it('refuses an API call with the session cookie from before the sign-out', async () => {
      const app = createAuthenticationApp();
      const signUp = await sendSignUp({ app, headers: { 'X-Forwarded-For': '203.0.113.33' } });
      const cookie = readSessionCookie(signUp);
      const signOut = await sendSignOut({ app, cookie, origin: 'http://localhost:3100' });
      const call = await sendSignedInCall({ app, cookie });

      expect([signOut.status, call.status]).toEqual([200, 401]);
    });
  });

  describe('when the server restarts after a sign-up', () => {
    it('accepts an API call with the session cookie from before the restart', async () => {
      const appBeforeRestart = createAuthenticationApp();
      const headers = { 'X-Forwarded-For': '203.0.113.34' };
      const signUp = await sendSignUp({ app: appBeforeRestart, headers });
      const cookie = readSessionCookie(signUp);
      const appAfterRestart = createAuthenticationApp();
      const call = await sendSignedInCall({ app: appAfterRestart, cookie });

      expect(call.status).toBe(200);
    });
  });

  describe('when an API call has no session cookie', () => {
    it('refuses the call with 401', async () => {
      const app = createAuthenticationApp();
      const call = await sendSignedInCall({ app, cookie: '' });

      expect(call.status).toBe(401);
    });
  });

  describe('when a password has 15 characters', () => {
    it('reports that the password is too short', async () => {
      const app = createAuthenticationApp();
      const headers = { 'X-Forwarded-For': '203.0.113.35' };
      const signUp = { ...createSignUp(), password: 'x'.repeat(15) };

      const response = await sendSignUp({ app, headers }, signUp);

      expect(response.body).toMatchObject({ message: 'Password too short' });
    });
  });

  describe('when a password has 16 characters', () => {
    it('accepts the sign-up', async () => {
      const app = createAuthenticationApp();
      const headers = { 'X-Forwarded-For': '203.0.113.36' };
      const signUp = { ...createSignUp(), password: 'x'.repeat(16) };

      const response = await sendSignUp({ app, headers }, signUp);

      expect(response.status).toBe(200);
    });
  });

  describe('when a password has 129 characters', () => {
    it('reports that the password is too long', async () => {
      const app = createAuthenticationApp();
      const headers = { 'X-Forwarded-For': '203.0.113.37' };
      const signUp = { ...createSignUp(), password: 'x'.repeat(129) };

      const response = await sendSignUp({ app, headers }, signUp);

      expect(response.body).toMatchObject({ code: 'PASSWORD_TOO_LONG' });
    });
  });
});
