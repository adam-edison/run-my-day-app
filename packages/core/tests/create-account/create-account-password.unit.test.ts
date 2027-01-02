import { describe, expect, it } from 'vitest';
import { createActor } from 'xstate';

import { createCreateAccountMachine } from '../../src/create-account/create-account.machine';

describe('create account with a short password', () => {
  it('stays on the form with a password problem and sends no sign-up', () => {
    const signUps: unknown[] = [];
    const authentication = {
      signIn: () => Promise.resolve({ type: 'succeeded' as const }),
      signUp: (account: unknown) => {
        signUps.push(account);
        return Promise.resolve({ type: 'succeeded' as const });
      },
      signOut: () => Promise.resolve({ type: 'succeeded' as const }),
    };
    const signUpRulesApi = { readRules: () => Promise.resolve({ needsInvitationCode: false }) };
    const effects = { afterSignIn: () => undefined };
    const machine = createCreateAccountMachine(authentication, signUpRulesApi, effects);
    const actor = createActor(machine).start();

    actor.send({
      type: 'submitted',
      account: { name: 'Ada', email: 'ada@example.com', password: 'x'.repeat(8) },
    });

    expect(actor.getSnapshot()).toMatchObject({
      value: 'editing',
      context: { failure: { type: 'passwordProblem' } },
    });
    expect(signUps).toEqual([]);
  });
});
