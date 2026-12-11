import { describe, expect, it, vi } from 'vitest';

import { type AuthenticationOutcome } from '../../src/authentication/authentication';
import { createAuthenticationFixture } from '../_fixtures/authentication.fixture';

describe('authentication store', () => {
  it('signs in with the entered credentials and runs the sign-in effect', async () => {
    const { store, authentication, effects } = createAuthenticationFixture();
    authentication.signIn.mockResolvedValue({ kind: 'succeeded' });

    store.send({ type: 'signInFieldChanged', field: 'email', value: 'ada@example.com' });
    store.send({ type: 'signInFieldChanged', field: 'password', value: 'a-long-test-password' });
    store.send({ type: 'signInSubmitted' });

    expect(authentication.signIn).toHaveBeenCalledExactlyOnceWith(
      { email: 'ada@example.com', password: 'a-long-test-password' },
      expect.any(AbortSignal)
    );
    await vi.waitFor(() =>
      expect(store.getSnapshot()).toMatchObject({
        phase: 'idle',
        signIn: { email: '', password: '' },
        failure: null,
      })
    );
    expect(effects.afterSignIn).toHaveBeenCalledTimes(1);
    expect(effects.afterSignOut).not.toHaveBeenCalled();
  });

  it('creates the account with its own fields and runs the sign-in effect', async () => {
    const { store, authentication, effects } = createAuthenticationFixture();
    authentication.signUp.mockResolvedValue({ kind: 'succeeded' });

    store.send({ type: 'signInFieldChanged', field: 'email', value: 'other@example.com' });
    store.send({ type: 'signInFieldChanged', field: 'password', value: 'a-long-test-password' });
    store.send({ type: 'accountFieldChanged', field: 'name', value: 'Ada' });
    store.send({ type: 'accountFieldChanged', field: 'email', value: 'ada@example.com' });
    store.send({ type: 'accountFieldChanged', field: 'password', value: 'a-long-test-password' });

    expect(store.getSnapshot().signIn).toEqual({
      email: 'other@example.com',
      password: 'a-long-test-password',
    });

    store.send({ type: 'accountSubmitted' });

    expect(authentication.signUp).toHaveBeenCalledExactlyOnceWith(
      { name: 'Ada', email: 'ada@example.com', password: 'a-long-test-password' },
      expect.any(AbortSignal)
    );
    await vi.waitFor(() =>
      expect(store.getSnapshot()).toMatchObject({
        phase: 'idle',
        account: { name: '', email: '', password: '' },
        failure: null,
      })
    );
    expect(effects.afterSignIn).toHaveBeenCalledTimes(1);
    expect(effects.afterSignOut).not.toHaveBeenCalled();
  });

  it('signs out and runs the sign-out effect', async () => {
    const { store, authentication, effects } = createAuthenticationFixture();
    authentication.signOut.mockResolvedValue({ kind: 'succeeded' });

    store.send({ type: 'signOutSubmitted' });

    expect(authentication.signOut).toHaveBeenCalledExactlyOnceWith(expect.any(AbortSignal));
    await vi.waitFor(() =>
      expect(store.getSnapshot()).toMatchObject({ phase: 'idle', failure: null })
    );
    expect(effects.afterSignOut).toHaveBeenCalledTimes(1);
    expect(effects.afterSignIn).not.toHaveBeenCalled();
  });

  it('keeps the credentials and records why sign-in was refused', async () => {
    const { store, authentication, effects } = createAuthenticationFixture();
    authentication.signIn.mockResolvedValue({ kind: 'refused', reason: 'wrongCredentials' });

    store.send({ type: 'signInFieldChanged', field: 'email', value: 'ada@example.com' });
    store.send({ type: 'signInFieldChanged', field: 'password', value: 'a-wrong-password' });
    store.send({ type: 'signInSubmitted' });

    await vi.waitFor(() =>
      expect(store.getSnapshot()).toMatchObject({
        phase: 'idle',
        signIn: { email: 'ada@example.com', password: 'a-wrong-password' },
        failure: { request: 'signIn', kind: 'refused', reason: 'wrongCredentials' },
      })
    );
    expect(effects.afterSignIn).not.toHaveBeenCalled();
  });

  it('records that the account already exists', async () => {
    const { store, authentication, effects } = createAuthenticationFixture();
    authentication.signUp.mockResolvedValue({ kind: 'refused', reason: 'accountExists' });

    store.send({ type: 'accountFieldChanged', field: 'name', value: 'Ada' });
    store.send({ type: 'accountFieldChanged', field: 'email', value: 'ada@example.com' });
    store.send({ type: 'accountFieldChanged', field: 'password', value: 'a-long-test-password' });
    store.send({ type: 'accountSubmitted' });

    await vi.waitFor(() =>
      expect(store.getSnapshot()).toMatchObject({
        phase: 'idle',
        failure: { request: 'signUp', kind: 'refused', reason: 'accountExists' },
      })
    );
    expect(effects.afterSignIn).not.toHaveBeenCalled();
  });

  it('records a generic refusal to sign out', async () => {
    const { store, authentication, effects } = createAuthenticationFixture();
    authentication.signOut.mockResolvedValue({ kind: 'refused', reason: 'other' });

    store.send({ type: 'signOutSubmitted' });

    await vi.waitFor(() =>
      expect(store.getSnapshot()).toMatchObject({
        phase: 'idle',
        failure: { request: 'signOut', kind: 'refused', reason: 'other' },
      })
    );
    expect(effects.afterSignOut).not.toHaveBeenCalled();
  });

  it('records an unreachable server and clears the failure on retry', async () => {
    const { store, authentication, effects } = createAuthenticationFixture();
    authentication.signOut
      .mockResolvedValueOnce({ kind: 'serverUnreachable' })
      .mockResolvedValueOnce({ kind: 'succeeded' });

    store.send({ type: 'signOutSubmitted' });

    await vi.waitFor(() =>
      expect(store.getSnapshot()).toMatchObject({
        phase: 'idle',
        failure: { request: 'signOut', kind: 'serverUnreachable' },
      })
    );
    expect(effects.afterSignOut).not.toHaveBeenCalled();

    store.send({ type: 'signOutSubmitted' });

    expect(store.getSnapshot()).toMatchObject({ phase: 'signingOut', failure: null });
    await vi.waitFor(() => expect(store.getSnapshot().phase).toBe('idle'));
  });

  it('records the empty sign-in fields without sending a request', () => {
    const { store, authentication } = createAuthenticationFixture();

    store.send({ type: 'signInSubmitted' });

    expect(store.getSnapshot()).toMatchObject({
      phase: 'idle',
      failure: { request: 'signIn', kind: 'emptyFields', labels: ['Email', 'Password'] },
    });
    expect(authentication.signIn).not.toHaveBeenCalled();
  });

  it('records only the empty account fields in form order', () => {
    const { store, authentication } = createAuthenticationFixture();

    store.send({ type: 'accountFieldChanged', field: 'email', value: 'ada@example.com' });
    store.send({ type: 'accountSubmitted' });

    expect(store.getSnapshot()).toMatchObject({
      phase: 'idle',
      failure: { request: 'signUp', kind: 'emptyFields', labels: ['Name', 'Password'] },
    });
    expect(authentication.signUp).not.toHaveBeenCalled();
  });

  it('ignores all submits while a sign-out request is pending', async () => {
    const { store, authentication, effects } = createAuthenticationFixture();
    let answerRequest!: (outcome: AuthenticationOutcome) => void;
    const pending = new Promise<AuthenticationOutcome>(resolve => {
      answerRequest = resolve;
    });
    authentication.signOut.mockReturnValue(pending);

    store.send({ type: 'signOutSubmitted' });
    store.send({ type: 'signOutSubmitted' });
    store.send({ type: 'signInSubmitted' });
    store.send({ type: 'accountSubmitted' });

    expect(store.getSnapshot()).toMatchObject({ phase: 'signingOut', failure: null });
    expect(authentication.signOut).toHaveBeenCalledTimes(1);
    expect(authentication.signIn).not.toHaveBeenCalled();
    expect(authentication.signUp).not.toHaveBeenCalled();
    answerRequest({ kind: 'succeeded' });

    await vi.waitFor(() => expect(store.getSnapshot().phase).toBe('idle'));
    expect(effects.afterSignOut).toHaveBeenCalledTimes(1);
  });

  it('exposes the original unexpected error and releases the request lock', async () => {
    const { store, authentication, effects } = createAuthenticationFixture();
    const error = new Error('Unexpected failure');
    authentication.signOut.mockRejectedValue(error);

    store.send({ type: 'signOutSubmitted' });

    await vi.waitFor(() =>
      expect(store.getSnapshot()).toMatchObject({ phase: 'idle', failure: null })
    );
    const { unexpectedError } = store.getSnapshot();
    expect(unexpectedError?.error).toBe(error);
    expect(effects.afterSignOut).not.toHaveBeenCalled();
  });
});
