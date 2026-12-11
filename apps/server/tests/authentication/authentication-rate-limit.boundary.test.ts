import { describe, expect, it } from 'vitest';

import {
  createAppWithSignUpLimit,
  createAuthenticationApp,
  createSignUp,
  sendSignIn,
  sendSignUp,
  sendSignUps,
} from '../_fixtures/authentication/authentication-app';

describe('rate limits on sign-up and sign-in', () => {
  describe('with a limit of 3 sign-ups per hour from one address', () => {
    it('accepts the 3rd sign-up', async () => {
      const app = createAppWithSignUpLimit(3);
      const headers = { 'X-Forwarded-For': '203.0.113.10' };
      await sendSignUps(2, { app, headers });

      const signUp = await sendSignUp({ app, headers });

      expect(signUp.status).toBe(200);
    });

    it('answers 429 to the 4th sign-up', async () => {
      const app = createAppWithSignUpLimit(3);
      const headers = { 'X-Forwarded-For': '203.0.113.11' };
      await sendSignUps(3, { app, headers });

      const signUp = await sendSignUp({ app, headers });

      expect(signUp.status).toBe(429);
    });

    it('accepts a sign-up from another address after 3 from the first', async () => {
      const app = createAppWithSignUpLimit(3);
      await sendSignUps(3, { app, headers: { 'X-Forwarded-For': '203.0.113.12' } });

      const signUp = await sendSignUp({ app, headers: { 'X-Forwarded-For': '203.0.113.13' } });

      expect(signUp.status).toBe(200);
    });
  });

  describe('when a client sends its own client address header after 3 sign-ups', () => {
    it('answers 429 to the 4th sign-up', async () => {
      const app = createAppWithSignUpLimit(3);
      const forwardedFor = { 'X-Forwarded-For': '203.0.113.14' };
      await sendSignUps(3, { app, headers: forwardedFor });
      const fakedAddress = { ...forwardedFor, 'x-run-my-day-client-address': '198.51.100.1' };

      const signUp = await sendSignUp({ app, headers: fakedAddress });

      expect(signUp.status).toBe(429);
    });
  });

  describe('when one address sends 4 sign-ins within 10 seconds', () => {
    it('answers 429 to the 4th sign-in', async () => {
      const app = createAuthenticationApp();
      const signUp = createSignUp();

      await sendSignUp({ app, headers: { 'X-Forwarded-For': '203.0.113.20' } }, signUp);
      
      const signIn = { app, headers: { 'X-Forwarded-For': '203.0.113.21' }, ...signUp };
      await sendSignIn(signIn);
      await sendSignIn(signIn);
      await sendSignIn(signIn);

      const fourthSignIn = await sendSignIn(signIn);

      expect(fourthSignIn.status).toBe(429);
    });

    it('accepts a sign-in from another address after three from the first', async () => {
      const app = createAuthenticationApp();
      const signUp = createSignUp();

      await sendSignUp({ app, headers: { 'X-Forwarded-For': '203.0.113.22' } }, signUp);

      const firstAddress = { app, headers: { 'X-Forwarded-For': '203.0.113.23' }, ...signUp };
      await sendSignIn(firstAddress);
      await sendSignIn(firstAddress);
      await sendSignIn(firstAddress);

      const otherAddress = { app, headers: { 'X-Forwarded-For': '203.0.113.24' }, ...signUp };
      const signIn = await sendSignIn(otherAddress);

      expect(signIn.status).toBe(200);
    });
  });
});
