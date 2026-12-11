import { describe, expect, it, onTestFinished, vi } from 'vitest';

import { createSignInFixture, holdAuthenticationAnswer } from '../_fixtures/authentication.fixture';

describe('sign-in store', () => {
  it('signs in with the submitted credentials and runs the sign-in effect', async () => {
    const { store, authentication, effects } = createSignInFixture();
    authentication.signIn.mockResolvedValue({ kind: 'succeeded' });
    const credentials = { email: 'ada@example.com', password: 'a-long-test-password' };

    store.send({ type: 'submitted', credentials });

    expect(authentication.signIn).toHaveBeenCalledExactlyOnceWith(
      credentials,
      expect.any(AbortSignal)
    );
    await vi.waitFor(() =>
      expect(store.getSnapshot()).toMatchObject({
        phase: 'signedIn',
        credentials,
        failure: null,
      })
    );
    expect(effects.afterSignIn).toHaveBeenCalledTimes(1);
    expect(effects.afterSignOut).not.toHaveBeenCalled();
  });

  it.each(['wrongCredentials', 'other', 'accountExists'] as const)(
    'records the %s refusal and retains the submitted credentials',
    async reason => {
      const { store, authentication, effects } = createSignInFixture();
      authentication.signIn.mockResolvedValue({ kind: 'refused', reason });
      const credentials = { email: 'ada@example.com', password: 'a-long-test-password' };

      store.send({ type: 'submitted', credentials });

      await vi.waitFor(() =>
        expect(store.getSnapshot()).toMatchObject({
          phase: 'editing',
          credentials,
          failure: { kind: 'refused', reason },
        })
      );
      expect(effects.afterSignIn).not.toHaveBeenCalled();
    }
  );

  it('records an unreachable server and clears the failure on retry', async () => {
    const { store, authentication, effects } = createSignInFixture();
    authentication.signIn
      .mockResolvedValueOnce({ kind: 'serverUnreachable' })
      .mockResolvedValueOnce({ kind: 'succeeded' });
    const credentials = { email: 'ada@example.com', password: 'a-long-test-password' };

    store.send({ type: 'submitted', credentials });

    await vi.waitFor(() =>
      expect(store.getSnapshot()).toMatchObject({
        phase: 'editing',
        failure: { kind: 'serverUnreachable' },
      })
    );
    expect(effects.afterSignIn).not.toHaveBeenCalled();

    store.send({ type: 'submitted', credentials });

    expect(store.getSnapshot()).toMatchObject({ phase: 'signingIn', failure: null });
    await vi.waitFor(() => expect(store.getSnapshot().phase).toBe('signedIn'));
  });

  it('records the empty fields in form order without sending a request', () => {
    const { store, authentication } = createSignInFixture();
    const credentials = { email: '', password: '' };

    store.send({ type: 'submitted', credentials });

    expect(store.getSnapshot()).toMatchObject({
      phase: 'editing',
      failure: { kind: 'emptyFields', labels: ['Email', 'Password'] },
    });
    expect(authentication.signIn).not.toHaveBeenCalled();
  });

  it('ignores a second submit while a request is pending', async () => {
    const { store, authentication, effects } = createSignInFixture();
    const { promise, answer } = holdAuthenticationAnswer();
    authentication.signIn.mockReturnValue(promise);
    const credentials = { email: 'ada@example.com', password: 'a-long-test-password' };
    const secondCredentials = { email: 'grace@example.com', password: 'a-wrong-password' };

    store.send({ type: 'submitted', credentials });
    store.send({ type: 'submitted', credentials: secondCredentials });

    expect(store.getSnapshot()).toMatchObject({ phase: 'signingIn', credentials });
    expect(authentication.signIn).toHaveBeenCalledExactlyOnceWith(
      credentials,
      expect.any(AbortSignal)
    );

    answer({ kind: 'succeeded' });
    await vi.waitFor(() => expect(store.getSnapshot().phase).toBe('signedIn'));
    expect(effects.afterSignIn).toHaveBeenCalledTimes(1);
  });

  it('exposes the original unexpected error and leaves the request state', async () => {
    const { store, authentication, effects } = createSignInFixture();
    const error = new Error('Unexpected failure');
    authentication.signIn.mockRejectedValue(error);
    const credentials = { email: 'ada@example.com', password: 'a-long-test-password' };

    store.send({ type: 'submitted', credentials });

    await vi.waitFor(() =>
      expect(store.getSnapshot()).toMatchObject({ phase: 'editing', failure: null })
    );
    const { unexpectedError } = store.getSnapshot();
    expect(unexpectedError?.error).toBe(error);
    expect(effects.afterSignIn).not.toHaveBeenCalled();
  });

  it('resets the submission when the completed store is subscribed again', async () => {
    const { store, authentication, unsubscribe } = createSignInFixture();
    authentication.signIn.mockResolvedValue({ kind: 'succeeded' });
    const credentials = { email: 'ada@example.com', password: 'a-long-test-password' };

    store.send({ type: 'submitted', credentials });
    await vi.waitFor(() => expect(store.getSnapshot().phase).toBe('signedIn'));
    unsubscribe();

    const unsubscribeAgain = store.subscribe(vi.fn());
    onTestFinished(unsubscribeAgain);

    expect(store.getSnapshot()).toEqual({
      phase: 'editing',
      credentials: { email: '', password: '' },
      failure: null,
      unexpectedError: null,
    });
  });
});
