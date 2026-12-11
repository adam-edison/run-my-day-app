import { describe, expect, it } from 'vitest';

import {
  createAuthenticationApp,
  readSessionCookie,
  sendSignOut,
  sendSignUp,
} from '../_fixtures/authentication/authentication-app';

describe('cross-site requests to Better Auth', () => {
  describe('when a sign-up comes from the BETTER_AUTH_URL origin', () => {
    it('accepts the sign-up', async () => {
      const app = createAuthenticationApp();
      const headers = { 'X-Forwarded-For': '203.0.113.40', Origin: 'http://localhost:3100' };

      const response = await sendSignUp({ app, headers });

      expect(response.status).toBe(200);
    });
  });

  describe('when a sign-up comes from another site', () => {
    it('refuses the sign-up with 403', async () => {
      const app = createAuthenticationApp();
      const headers = { 'X-Forwarded-For': '203.0.113.41', Origin: 'https://attacker.example' };

      const response = await sendSignUp({ app, headers });

      expect(response.status).toBe(403);
    });
  });

  describe("when another site sends a sign-out with the user's session cookie", () => {
    it('refuses the sign-out with 403', async () => {
      const app = createAuthenticationApp();
      const signUp = await sendSignUp({ app, headers: { 'X-Forwarded-For': '203.0.113.42' } });
      const cookie = readSessionCookie(signUp);
      const signOut = await sendSignOut({ app, cookie, origin: 'https://attacker.example' });

      expect(signOut.status).toBe(403);
    });
  });
});
