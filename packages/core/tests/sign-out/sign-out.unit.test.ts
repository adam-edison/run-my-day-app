import { describe, expect, it, vi } from 'vitest';

import {
  createSignOutFixture,
  holdAuthenticationAnswer,
} from '../_fixtures/authentication.fixture';

describe('sign-out store', () => {
  it('signs out and runs the sign-out effect', async () => {
    const { store, authentication, effects } = createSignOutFixture();
    authentication.signOut.mockResolvedValue({ kind: 'succeeded' });

    store.send({ type: 'submitted' });

    expect(authentication.signOut).toHaveBeenCalledExactlyOnceWith(expect.any(AbortSignal));
    await vi.waitFor(() =>
      expect(store.getSnapshot()).toMatchObject({
        phase: 'signedOut',
        failure: null,
      })
    );
    expect(effects.afterSignOut).toHaveBeenCalledTimes(1);
    expect(effects.afterSignIn).not.toHaveBeenCalled();
  });

  it.each(['other', 'accountExists', 'wrongCredentials'] as const)(
    'records the %s refusal',
    async reason => {
      const { store, authentication, effects } = createSignOutFixture();
      authentication.signOut.mockResolvedValue({ kind: 'refused', reason });

      store.send({ type: 'submitted' });

      await vi.waitFor(() =>
        expect(store.getSnapshot()).toMatchObject({
          phase: 'ready',
          failure: { kind: 'refused', reason },
        })
      );
      expect(effects.afterSignOut).not.toHaveBeenCalled();
    }
  );

  it('records an unreachable server and clears the failure on retry', async () => {
    const { store, authentication, effects } = createSignOutFixture();
    authentication.signOut
      .mockResolvedValueOnce({ kind: 'serverUnreachable' })
      .mockResolvedValueOnce({ kind: 'succeeded' });

    store.send({ type: 'submitted' });

    await vi.waitFor(() =>
      expect(store.getSnapshot()).toMatchObject({
        phase: 'ready',
        failure: { kind: 'serverUnreachable' },
      })
    );
    expect(effects.afterSignOut).not.toHaveBeenCalled();

    store.send({ type: 'submitted' });

    expect(store.getSnapshot()).toMatchObject({ phase: 'signingOut', failure: null });
    await vi.waitFor(() => expect(store.getSnapshot().phase).toBe('signedOut'));
  });

  it('ignores a second submit while a request is pending', async () => {
    const { store, authentication, effects } = createSignOutFixture();
    const { promise, answer } = holdAuthenticationAnswer();
    authentication.signOut.mockReturnValue(promise);

    store.send({ type: 'submitted' });
    store.send({ type: 'submitted' });

    expect(store.getSnapshot().phase).toBe('signingOut');
    expect(authentication.signOut).toHaveBeenCalledTimes(1);

    answer({ kind: 'succeeded' });
    await vi.waitFor(() => expect(store.getSnapshot().phase).toBe('signedOut'));
    expect(effects.afterSignOut).toHaveBeenCalledTimes(1);
  });

  it('exposes the original unexpected error and leaves the request state', async () => {
    const { store, authentication, effects } = createSignOutFixture();
    const error = new Error('Unexpected failure');
    authentication.signOut.mockRejectedValue(error);

    store.send({ type: 'submitted' });

    await vi.waitFor(() =>
      expect(store.getSnapshot()).toMatchObject({ phase: 'ready', failure: null })
    );
    const { unexpectedError } = store.getSnapshot();
    expect(unexpectedError?.error).toBe(error);
    expect(effects.afterSignOut).not.toHaveBeenCalled();
  });
});
