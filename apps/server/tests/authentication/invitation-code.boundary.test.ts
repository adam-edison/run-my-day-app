import { describe, expect, it } from 'vitest';

import {
  createAppThatNeedsInvitationCode,
  createAuthenticationApp,
  createSignUp,
  sendSignIn,
  sendSignUp,
  signUpWithCode,
} from '../_fixtures/authentication/authentication-app';
import { createOwnerDatabaseClient } from '../_fixtures/database/test-database';
import { TestInvitationCodeRepository } from '../_repositories/test-invitation-code.repository';

describe('sign-up with an invitation code', () => {
  describe('on a server that needs a code', () => {
    it('creates two accounts with the same code, and links both to it', async () => {
      const codes = new TestInvitationCodeRepository({
        databaseClient: createOwnerDatabaseClient(),
      });
      await codes.addCode('SHARED-1');
      const app = createAppThatNeedsInvitationCode();
      const headers = { 'X-Forwarded-For': '203.0.113.60' };
      const ada = { ...createSignUp(), invitationCode: 'SHARED-1' };
      const ben = { ...createSignUp(), name: 'Ben', invitationCode: 'SHARED-1' };

      const responses = [
        await sendSignUp({ app, headers }, ada),
        await sendSignUp({ app, headers }, ben),
      ];

      expect(responses.map(({ status }) => status)).toEqual([200, 200]);
      expect(await codes.findUsersWithCode(ada.email)).toEqual([{ name: 'Ada', code: 'SHARED-1' }]);
      expect(await codes.findUsersWithCode(ben.email)).toEqual([{ name: 'Ben', code: 'SHARED-1' }]);
    });

    it('accepts small letters and spaces around the code', async () => {
      const codes = new TestInvitationCodeRepository({
        databaseClient: createOwnerDatabaseClient(),
      });
      await codes.addCode('SPACED-1');
      const app = createAppThatNeedsInvitationCode();
      const headers = { 'X-Forwarded-For': '203.0.113.61' };

      const response = await sendSignUp(
        { app, headers },
        { ...createSignUp(), invitationCode: ' spaced-1 ' }
      );

      expect(response.status).toBe(200);
    });

    it('follows each change of a code without a restart', async () => {
      const codes = new TestInvitationCodeRepository({
        databaseClient: createOwnerDatabaseClient(),
      });
      const app = createAppThatNeedsInvitationCode();

      const headers = { 'X-Forwarded-For': '203.0.113.62' };
      const unknown = await signUpWithCode({ app, headers }, 'CHANGED-1');
      await codes.addCode('CHANGED-1');
      const added = await signUpWithCode({ app, headers }, 'CHANGED-1');
      await codes.setValid('CHANGED-1', false);
      const invalid = await signUpWithCode({ app, headers }, 'CHANGED-1');
      await codes.setValid('CHANGED-1', true);
      const validAgain = await signUpWithCode({ app, headers }, 'CHANGED-1');

      expect({ unknown, added, invalid, validAgain }).toEqual({
        unknown: 403,
        added: 200,
        invalid: 403,
        validAgain: 200,
      });
    });

    it.each([
      { title: 'an unknown code', invitationCode: 'UNKNOWN-1', address: '203.0.113.63' },
      { title: 'an empty code', invitationCode: '', address: '203.0.113.64' },
      { title: 'no code', invitationCode: undefined, address: '203.0.113.65' },
    ])('refuses $title, and saves no user', async ({ invitationCode, address }) => {
      const codes = new TestInvitationCodeRepository({
        databaseClient: createOwnerDatabaseClient(),
      });
      const app = createAppThatNeedsInvitationCode();
      const signUp = { ...createSignUp(), invitationCode };

      const response = await sendSignUp({ app, headers: { 'X-Forwarded-For': address } }, signUp);

      expect({ status: response.status, body: response.body }).toEqual({
        status: 403,
        body: { code: 'INVITATION_CODE_REFUSED', message: 'The invitation code is not valid' },
      });
      expect(await codes.findUsersWithCode(signUp.email)).toEqual([]);
    });

    it('signs in an account after its code became invalid', async () => {
      const codes = new TestInvitationCodeRepository({
        databaseClient: createOwnerDatabaseClient(),
      });
      await codes.addCode('ENDED-1');
      const app = createAppThatNeedsInvitationCode();
      const headers = { 'X-Forwarded-For': '203.0.113.66' };
      const signUp = { ...createSignUp(), invitationCode: 'ENDED-1' };
      await sendSignUp({ app, headers }, signUp);
      await codes.setValid('ENDED-1', false);

      const signIn = await sendSignIn({ app, headers, ...signUp });

      expect(signIn.status).toBe(200);
    });

    it('says that the account exists when the code is not valid either', async () => {
      const codes = new TestInvitationCodeRepository({
        databaseClient: createOwnerDatabaseClient(),
      });
      await codes.addCode('EXISTS-1');
      const app = createAppThatNeedsInvitationCode();
      const headers = { 'X-Forwarded-For': '203.0.113.67' };
      const signUp = { ...createSignUp(), invitationCode: 'EXISTS-1' };
      await sendSignUp({ app, headers }, signUp);

      const response = await sendSignUp(
        { app, headers },
        { ...signUp, invitationCode: 'UNKNOWN-2' }
      );

      expect(response.body).toMatchObject({ code: 'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL' });
    });

    it('counts refused codes toward the sign-ups per hour of an address', async () => {
      const app = createAppThatNeedsInvitationCode(1);
      const headers = { 'X-Forwarded-For': '203.0.113.68' };

      const first = await sendSignUp({ app, headers });
      const second = await sendSignUp({ app, headers });

      expect([first.status, second.status]).toEqual([403, 429]);
    });

    it('refuses a request that sets the link to a code itself', async () => {
      const codes = new TestInvitationCodeRepository({
        databaseClient: createOwnerDatabaseClient(),
      });
      await codes.addCode('DIRECT-1');
      const app = createAppThatNeedsInvitationCode();
      const signUp = {
        ...createSignUp(),
        invitationCode: 'DIRECT-1',
        invitationCodeId: '01980000-0000-7000-8000-000000000001',
      };

      const response = await sendSignUp(
        { app, headers: { 'X-Forwarded-For': '203.0.113.69' } },
        signUp
      );

      expect(response.status).toBe(400);
      expect(await codes.findUsersWithCode(signUp.email)).toEqual([]);
    });
  });

  describe('on a server that needs no code', () => {
    it('creates an account without a link to a code, also when the request has one', async () => {
      const codes = new TestInvitationCodeRepository({
        databaseClient: createOwnerDatabaseClient(),
      });
      await codes.addCode('IGNORED-1');
      const app = createAuthenticationApp();
      const headers = { 'X-Forwarded-For': '203.0.113.70' };
      const withoutCode = createSignUp();
      const withCode = { ...createSignUp(), name: 'Ben', invitationCode: 'IGNORED-1' };

      const responses = [
        await sendSignUp({ app, headers }, withoutCode),
        await sendSignUp({ app, headers }, withCode),
      ];

      expect(responses.map(({ status }) => status)).toEqual([200, 200]);
      expect(await codes.findUsersWithCode(withoutCode.email)).toEqual([
        { name: 'Ada', code: null },
      ]);
      expect(await codes.findUsersWithCode(withCode.email)).toEqual([{ name: 'Ben', code: null }]);
    });
  });
});
