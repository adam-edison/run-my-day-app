import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { createActor } from 'xstate';

import { createCreateAccountMachine } from '../../src/create-account/create-account';
import {
  createAuthenticationFixture,
  holdAuthenticationAnswer,
} from '../_fixtures/authentication.fixture';

describe('create-account store', () => {
  it('creates the account with the submitted values and runs the sign-in effect', async () => {
    const { authentication, effects } = createAuthenticationFixture();
    authentication.signUp.mockResolvedValue({ kind: 'succeeded' });
    const account = {
      name: 'Ada',
      email: 'ada@example.com',
      password: 'a-long-test-password',
    };

    const machine = createCreateAccountMachine(authentication, effects);
    const actor = createActor(machine);
    actor.start();
    onTestFinished(() => {
      actor.stop();
    });

    actor.send({ type: 'submitted', account });

    expect(authentication.signUp).toHaveBeenCalledExactlyOnceWith(account, expect.any(AbortSignal));
    await vi.waitFor(() =>
      expect(actor.getSnapshot()).toMatchObject({
        value: 'accountCreated',
        context: { account, failure: null },
      })
    );
    expect(effects.afterSignIn).toHaveBeenCalledTimes(1);
    expect(effects.afterSignOut).not.toHaveBeenCalled();
  });

  it.each(['accountExists', 'other', 'wrongCredentials'] as const)(
    'records the %s refusal and retains the submitted account',
    async reason => {
      const { authentication, effects } = createAuthenticationFixture();
      authentication.signUp.mockResolvedValue({ kind: 'refused', reason });
      const account = {
        name: 'Ada',
        email: 'ada@example.com',
        password: 'a-long-test-password',
      };

      const machine = createCreateAccountMachine(authentication, effects);
      const actor = createActor(machine);
      actor.start();
      onTestFinished(() => {
        actor.stop();
      });

      actor.send({ type: 'submitted', account });

      await vi.waitFor(() =>
        expect(actor.getSnapshot()).toMatchObject({
          value: 'editing',
          context: { account, failure: { kind: 'refused', reason } },
        })
      );
      expect(effects.afterSignIn).not.toHaveBeenCalled();
    }
  );

  it('records an unreachable server and clears the failure on retry', async () => {
    const { authentication, effects } = createAuthenticationFixture();
    authentication.signUp
      .mockResolvedValueOnce({ kind: 'serverUnreachable' })
      .mockResolvedValueOnce({ kind: 'succeeded' });
    const account = {
      name: 'Ada',
      email: 'ada@example.com',
      password: 'a-long-test-password',
    };

    const machine = createCreateAccountMachine(authentication, effects);
    const actor = createActor(machine);
    actor.start();
    onTestFinished(() => {
      actor.stop();
    });

    actor.send({ type: 'submitted', account });

    await vi.waitFor(() =>
      expect(actor.getSnapshot()).toMatchObject({
        value: 'editing',
        context: { failure: { kind: 'serverUnreachable' } },
      })
    );
    expect(effects.afterSignIn).not.toHaveBeenCalled();

    actor.send({ type: 'submitted', account });

    expect(actor.getSnapshot()).toMatchObject({
      value: 'creatingAccount',
      context: { failure: null },
    });
    await vi.waitFor(() => expect(actor.getSnapshot().value).toBe('accountCreated'));
  });

  it('records the empty fields in form order without sending a request', () => {
    const { authentication, effects } = createAuthenticationFixture();
    const account = { name: '', email: 'ada@example.com', password: '' };

    const machine = createCreateAccountMachine(authentication, effects);
    const actor = createActor(machine);
    actor.start();
    onTestFinished(() => {
      actor.stop();
    });

    actor.send({ type: 'submitted', account });

    expect(actor.getSnapshot()).toMatchObject({
      value: 'editing',
      context: { failure: { kind: 'emptyFields', labels: ['Name', 'Password'] } },
    });
    expect(authentication.signUp).not.toHaveBeenCalled();
  });

  it('ignores a second submit while a request is pending', async () => {
    const { authentication, effects } = createAuthenticationFixture();
    const { promise, answer } = holdAuthenticationAnswer();
    authentication.signUp.mockReturnValue(promise);
    const account = {
      name: 'Ada',
      email: 'ada@example.com',
      password: 'a-long-test-password',
    };
    const secondAccount = {
      name: 'Grace',
      email: 'grace@example.com',
      password: 'a-wrong-password',
    };

    const machine = createCreateAccountMachine(authentication, effects);
    const actor = createActor(machine);
    actor.start();
    onTestFinished(() => {
      actor.stop();
    });

    actor.send({ type: 'submitted', account });
    actor.send({ type: 'submitted', account: secondAccount });

    expect(actor.getSnapshot()).toMatchObject({ value: 'creatingAccount', context: { account } });
    expect(authentication.signUp).toHaveBeenCalledExactlyOnceWith(account, expect.any(AbortSignal));

    answer({ kind: 'succeeded' });
    await vi.waitFor(() => expect(actor.getSnapshot().value).toBe('accountCreated'));
    expect(effects.afterSignIn).toHaveBeenCalledTimes(1);
  });

  it('exposes the original unexpected error and leaves the request state', async () => {
    const { authentication, effects } = createAuthenticationFixture();
    const error = new Error('Unexpected failure');
    authentication.signUp.mockRejectedValue(error);
    const account = {
      name: 'Ada',
      email: 'ada@example.com',
      password: 'a-long-test-password',
    };

    const machine = createCreateAccountMachine(authentication, effects);
    const actor = createActor(machine);
    actor.start();
    onTestFinished(() => {
      actor.stop();
    });

    actor.send({ type: 'submitted', account });

    await vi.waitFor(() =>
      expect(actor.getSnapshot()).toMatchObject({ value: 'editing', context: { failure: null } })
    );
    const { unexpectedError } = actor.getSnapshot().context;
    expect(unexpectedError?.error).toBe(error);
    expect(effects.afterSignIn).not.toHaveBeenCalled();
  });
});
