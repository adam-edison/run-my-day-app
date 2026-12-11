import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { createActor } from 'xstate';

import { createSignInMachine } from '../../src/sign-in/sign-in';
import {
  createAuthenticationFixture,
  holdAuthenticationAnswer,
} from '../_fixtures/authentication.fixture';

describe('sign-in store', () => {
  it('signs in with the submitted credentials and runs the sign-in effect', async () => {
    const { authentication, effects } = createAuthenticationFixture();
    authentication.signIn.mockResolvedValue({ kind: 'succeeded' });
    const credentials = { email: 'ada@example.com', password: 'a-long-test-password' };

    const machine = createSignInMachine(authentication, effects);
    const actor = createActor(machine);
    actor.start();
    onTestFinished(() => {
      actor.stop();
    });

    actor.send({ type: 'submitted', credentials });

    expect(authentication.signIn).toHaveBeenCalledExactlyOnceWith(
      credentials,
      expect.any(AbortSignal)
    );
    await vi.waitFor(() =>
      expect(actor.getSnapshot()).toMatchObject({
        value: 'signedIn',
        context: { credentials, failure: null },
      })
    );
    expect(effects.afterSignIn).toHaveBeenCalledTimes(1);
    expect(effects.afterSignOut).not.toHaveBeenCalled();
  });

  it.each(['wrongCredentials', 'other', 'accountExists'] as const)(
    'records the %s refusal and retains the submitted credentials',
    async reason => {
      const { authentication, effects } = createAuthenticationFixture();
      authentication.signIn.mockResolvedValue({ kind: 'refused', reason });
      const credentials = { email: 'ada@example.com', password: 'a-long-test-password' };

      const machine = createSignInMachine(authentication, effects);
      const actor = createActor(machine);
      actor.start();
      onTestFinished(() => {
        actor.stop();
      });

      actor.send({ type: 'submitted', credentials });

      await vi.waitFor(() =>
        expect(actor.getSnapshot()).toMatchObject({
          value: 'editing',
          context: { credentials, failure: { kind: 'refused', reason } },
        })
      );
      expect(effects.afterSignIn).not.toHaveBeenCalled();
    }
  );

  it('records an unreachable server and clears the failure on retry', async () => {
    const { authentication, effects } = createAuthenticationFixture();
    authentication.signIn
      .mockResolvedValueOnce({ kind: 'serverUnreachable' })
      .mockResolvedValueOnce({ kind: 'succeeded' });
    const credentials = { email: 'ada@example.com', password: 'a-long-test-password' };

    const machine = createSignInMachine(authentication, effects);
    const actor = createActor(machine);
    actor.start();
    onTestFinished(() => {
      actor.stop();
    });

    actor.send({ type: 'submitted', credentials });

    await vi.waitFor(() =>
      expect(actor.getSnapshot()).toMatchObject({
        value: 'editing',
        context: { failure: { kind: 'serverUnreachable' } },
      })
    );
    expect(effects.afterSignIn).not.toHaveBeenCalled();

    actor.send({ type: 'submitted', credentials });

    expect(actor.getSnapshot()).toMatchObject({ value: 'signingIn', context: { failure: null } });
    await vi.waitFor(() => expect(actor.getSnapshot().value).toBe('signedIn'));
  });

  it('records the empty fields in form order without sending a request', () => {
    const { authentication, effects } = createAuthenticationFixture();
    const credentials = { email: '', password: '' };

    const machine = createSignInMachine(authentication, effects);
    const actor = createActor(machine);
    actor.start();
    onTestFinished(() => {
      actor.stop();
    });

    actor.send({ type: 'submitted', credentials });

    expect(actor.getSnapshot()).toMatchObject({
      value: 'editing',
      context: { failure: { kind: 'emptyFields', labels: ['Email', 'Password'] } },
    });
    expect(authentication.signIn).not.toHaveBeenCalled();
  });

  it('ignores a second submit while a request is pending', async () => {
    const { authentication, effects } = createAuthenticationFixture();
    const { promise, answer } = holdAuthenticationAnswer();
    authentication.signIn.mockReturnValue(promise);
    const credentials = { email: 'ada@example.com', password: 'a-long-test-password' };
    const secondCredentials = { email: 'grace@example.com', password: 'a-wrong-password' };

    const machine = createSignInMachine(authentication, effects);
    const actor = createActor(machine);
    actor.start();
    onTestFinished(() => {
      actor.stop();
    });

    actor.send({ type: 'submitted', credentials });
    actor.send({ type: 'submitted', credentials: secondCredentials });

    expect(actor.getSnapshot()).toMatchObject({ value: 'signingIn', context: { credentials } });
    expect(authentication.signIn).toHaveBeenCalledExactlyOnceWith(
      credentials,
      expect.any(AbortSignal)
    );

    answer({ kind: 'succeeded' });
    await vi.waitFor(() => expect(actor.getSnapshot().value).toBe('signedIn'));
    expect(effects.afterSignIn).toHaveBeenCalledTimes(1);
  });

  it('exposes the original unexpected error and leaves the request state', async () => {
    const { authentication, effects } = createAuthenticationFixture();
    const error = new Error('Unexpected failure');
    authentication.signIn.mockRejectedValue(error);
    const credentials = { email: 'ada@example.com', password: 'a-long-test-password' };

    const machine = createSignInMachine(authentication, effects);
    const actor = createActor(machine);
    actor.start();
    onTestFinished(() => {
      actor.stop();
    });

    actor.send({ type: 'submitted', credentials });

    await vi.waitFor(() =>
      expect(actor.getSnapshot()).toMatchObject({ value: 'editing', context: { failure: null } })
    );
    const { unexpectedError } = actor.getSnapshot().context;
    expect(unexpectedError?.error).toBe(error);
    expect(effects.afterSignIn).not.toHaveBeenCalled();
  });

  it('resets the submission when the completed store is subscribed again', async () => {
    const { authentication, effects } = createAuthenticationFixture();
    authentication.signIn.mockResolvedValue({ kind: 'succeeded' });
    const credentials = { email: 'ada@example.com', password: 'a-long-test-password' };

    const machine = createSignInMachine(authentication, effects);
    const actor = createActor(machine);
    actor.start();
    onTestFinished(() => {
      actor.stop();
    });

    actor.send({ type: 'submitted', credentials });
    await vi.waitFor(() => expect(actor.getSnapshot().value).toBe('signedIn'));
    actor.stop();

    const nextActor = createActor(machine);
    nextActor.start();
    onTestFinished(() => {
      nextActor.stop();
    });

    const snapshot = nextActor.getSnapshot();

    expect(snapshot.value).toBe('editing');
    expect(snapshot.context).toEqual({
      credentials: { email: '', password: '' },
      failure: null,
      unexpectedError: null,
    });
  });
});
