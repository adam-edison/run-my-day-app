import { describe, expect, it, vi } from 'vitest';

import {
  createAccountFixture,
  enterAccount,
  holdAuthenticationAnswer,
} from '../_fixtures/authentication.fixture';

describe('create-account store', () => {
  it('creates the account with the entered fields, keeps them visible, and runs the sign-in effect', async () => {
    const { store, authentication, effects } = createAccountFixture();
    authentication.signUp.mockResolvedValue({ kind: 'succeeded' });
    const account = {
      name: 'Ada',
      email: 'ada@example.com',
      password: 'a-long-test-password',
    };
    enterAccount(store, account);

    store.send({ type: 'submitted' });

    expect(authentication.signUp).toHaveBeenCalledExactlyOnceWith(account, expect.any(AbortSignal));
    await vi.waitFor(() =>
      expect(store.getSnapshot()).toMatchObject({
        phase: 'accountCreated',
        ...account,
        failure: null,
      })
    );
    expect(effects.afterSignIn).toHaveBeenCalledTimes(1);
    expect(effects.afterSignOut).not.toHaveBeenCalled();
  });

  it.each(['accountExists', 'other', 'wrongCredentials'] as const)(
    'records the %s refusal and keeps the entered fields',
    async reason => {
      const { store, authentication, effects } = createAccountFixture();
      authentication.signUp.mockResolvedValue({ kind: 'refused', reason });
      const account = {
        name: 'Ada',
        email: 'ada@example.com',
        password: 'a-long-test-password',
      };
      enterAccount(store, account);

      store.send({ type: 'submitted' });

      await vi.waitFor(() =>
        expect(store.getSnapshot()).toMatchObject({
          phase: 'editing',
          ...account,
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
    enterAccount(store, account);

    store.send({ type: 'submitted' });

    await vi.waitFor(() =>
      expect(store.getSnapshot()).toMatchObject({
        phase: 'editing',
        failure: { kind: 'serverUnreachable' },
      })
    );
    expect(effects.afterSignIn).not.toHaveBeenCalled();

    store.send({ type: 'submitted' });

    expect(store.getSnapshot()).toMatchObject({ phase: 'creatingAccount', failure: null });
    await vi.waitFor(() => expect(store.getSnapshot().phase).toBe('accountCreated'));
  });

  it('records the empty fields in form order without sending a request', () => {
    const { store, authentication } = createAccountFixture();
    store.send({ type: 'fieldChanged', field: 'email', value: 'ada@example.com' });

    store.send({ type: 'submitted' });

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
    enterAccount(store, account);

    store.send({ type: 'submitted' });
    store.send({ type: 'submitted' });

    expect(store.getSnapshot().phase).toBe('creatingAccount');
    expect(authentication.signUp).toHaveBeenCalledTimes(1);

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
    enterAccount(store, account);

    store.send({ type: 'submitted' });

    await vi.waitFor(() =>
      expect(store.getSnapshot()).toMatchObject({ phase: 'editing', failure: null })
    );
    const { unexpectedError } = store.getSnapshot();
    expect(unexpectedError?.error).toBe(error);
    expect(effects.afterSignIn).not.toHaveBeenCalled();
  });
});
