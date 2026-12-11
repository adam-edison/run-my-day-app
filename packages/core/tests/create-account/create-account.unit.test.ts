import { describe, expect, it, vi } from 'vitest';

import {
  createAccountFixture,
  holdAuthenticationAnswer,
} from '../_fixtures/authentication.fixture';

describe('create-account store', () => {
  it('creates the account with the submitted values and runs the sign-in effect', async () => {
    const { store, authentication, effects } = createAccountFixture();
    authentication.signUp.mockResolvedValue({ kind: 'succeeded' });
    const account = {
      name: 'Ada',
      email: 'ada@example.com',
      password: 'a-long-test-password',
    };

    store.send({ type: 'submitted', account });

    expect(authentication.signUp).toHaveBeenCalledExactlyOnceWith(account, expect.any(AbortSignal));
    await vi.waitFor(() =>
      expect(store.getSnapshot()).toMatchObject({
        phase: 'accountCreated',
        account,
        failure: null,
      })
    );
    expect(effects.afterSignIn).toHaveBeenCalledTimes(1);
    expect(effects.afterSignOut).not.toHaveBeenCalled();
  });

  it.each(['accountExists', 'other', 'wrongCredentials'] as const)(
    'records the %s refusal and retains the submitted account',
    async reason => {
      const { store, authentication, effects } = createAccountFixture();
      authentication.signUp.mockResolvedValue({ kind: 'refused', reason });
      const account = {
        name: 'Ada',
        email: 'ada@example.com',
        password: 'a-long-test-password',
      };

      store.send({ type: 'submitted', account });

      await vi.waitFor(() =>
        expect(store.getSnapshot()).toMatchObject({
          phase: 'editing',
          account,
          failure: { kind: 'refused', reason },
        })
      );
      expect(effects.afterSignIn).not.toHaveBeenCalled();
    }
  );

  it('records an unreachable server and clears the failure on retry', async () => {
    const { store, authentication, effects } = createAccountFixture();
    authentication.signUp
      .mockResolvedValueOnce({ kind: 'serverUnreachable' })
      .mockResolvedValueOnce({ kind: 'succeeded' });
    const account = {
      name: 'Ada',
      email: 'ada@example.com',
      password: 'a-long-test-password',
    };

    store.send({ type: 'submitted', account });

    await vi.waitFor(() =>
      expect(store.getSnapshot()).toMatchObject({
        phase: 'editing',
        failure: { kind: 'serverUnreachable' },
      })
    );
    expect(effects.afterSignIn).not.toHaveBeenCalled();

    store.send({ type: 'submitted', account });

    expect(store.getSnapshot()).toMatchObject({ phase: 'creatingAccount', failure: null });
    await vi.waitFor(() => expect(store.getSnapshot().phase).toBe('accountCreated'));
  });

  it('records the empty fields in form order without sending a request', () => {
    const { store, authentication } = createAccountFixture();
    const account = { name: '', email: 'ada@example.com', password: '' };

    store.send({ type: 'submitted', account });

    expect(store.getSnapshot()).toMatchObject({
      phase: 'editing',
      failure: { kind: 'emptyFields', labels: ['Name', 'Password'] },
    });
    expect(authentication.signUp).not.toHaveBeenCalled();
  });

  it('ignores a second submit while a request is pending', async () => {
    const { store, authentication, effects } = createAccountFixture();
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

    store.send({ type: 'submitted', account });
    store.send({ type: 'submitted', account: secondAccount });

    expect(store.getSnapshot()).toMatchObject({ phase: 'creatingAccount', account });
    expect(authentication.signUp).toHaveBeenCalledExactlyOnceWith(account, expect.any(AbortSignal));

    answer({ kind: 'succeeded' });
    await vi.waitFor(() => expect(store.getSnapshot().phase).toBe('accountCreated'));
    expect(effects.afterSignIn).toHaveBeenCalledTimes(1);
  });

  it('exposes the original unexpected error and leaves the request state', async () => {
    const { store, authentication, effects } = createAccountFixture();
    const error = new Error('Unexpected failure');
    authentication.signUp.mockRejectedValue(error);
    const account = {
      name: 'Ada',
      email: 'ada@example.com',
      password: 'a-long-test-password',
    };

    store.send({ type: 'submitted', account });

    await vi.waitFor(() =>
      expect(store.getSnapshot()).toMatchObject({ phase: 'editing', failure: null })
    );
    const { unexpectedError } = store.getSnapshot();
    expect(unexpectedError?.error).toBe(error);
    expect(effects.afterSignIn).not.toHaveBeenCalled();
  });
});
