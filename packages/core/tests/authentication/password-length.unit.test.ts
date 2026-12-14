import { describe, expect, it } from 'vitest';
import { createActor } from 'xstate';

import { checkPasswordLength } from '../../src/authentication/authentication.helpers';
import { createCreateAccountMachine } from '../../src/create-account/create-account.machine';

describe('password length', () => {
  it('refuses a password of 15 characters as too short', () => {
    expect(checkPasswordLength('x'.repeat(15))).toBe('tooShort');
  });

  it('allows a password of 16 characters', () => {
    expect(checkPasswordLength('x'.repeat(16))).toBe('allowed');
  });

  it('allows a password of 128 characters', () => {
    expect(checkPasswordLength('x'.repeat(128))).toBe('allowed');
  });

  it('refuses a password of 129 characters as too long', () => {
    expect(checkPasswordLength('x'.repeat(129))).toBe('tooLong');
  });
});

describe('create account with a short password', () => {
  it('stays on the form with the problem and sends no sign-up', () => {
    const signUps: unknown[] = [];
    const authentication = {
      signIn: () => Promise.resolve({ type: 'succeeded' as const }),
      signUp: (account: unknown) => {
        signUps.push(account);
        return Promise.resolve({ type: 'succeeded' as const });
      },
      signOut: () => Promise.resolve({ type: 'succeeded' as const }),
    };
    const machine = createCreateAccountMachine(authentication, { afterSignIn: () => undefined });
    const actor = createActor(machine).start();

    actor.send({
      type: 'submitted',
      account: { name: 'Ada', email: 'ada@example.com', password: 'x'.repeat(8) },
    });

    expect(actor.getSnapshot()).toMatchObject({
      value: 'editing',
      context: { failure: { type: 'passwordProblem', problem: 'tooShort' } },
    });
    expect(signUps).toEqual([]);
  });
});
