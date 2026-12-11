import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { createActor } from 'xstate';

import { createSignOutMachine } from '../../src/sign-out/sign-out';
import {
  createAuthenticationFixture,
  holdAuthenticationAnswer,
} from '../_fixtures/authentication.fixture';

describe('sign-out store', () => {
  it('signs out and runs the sign-out effect', async () => {
    const { authentication, effects } = createAuthenticationFixture();
    authentication.signOut.mockResolvedValue({ kind: 'succeeded' });

    const machine = createSignOutMachine(authentication, effects);
    const actor = createActor(machine);
    actor.start();
    onTestFinished(() => {
      actor.stop();
    });

    actor.send({ type: 'submitted' });

    expect(authentication.signOut).toHaveBeenCalledExactlyOnceWith(expect.any(AbortSignal));
    await vi.waitFor(() =>
      expect(actor.getSnapshot()).toMatchObject({ value: 'signedOut', context: { failure: null } })
    );
    expect(effects.afterSignOut).toHaveBeenCalledTimes(1);
    expect(effects.afterSignIn).not.toHaveBeenCalled();
  });

  it.each(['other', 'accountExists', 'wrongCredentials'] as const)(
    'records the %s refusal',
    async reason => {
      const { authentication, effects } = createAuthenticationFixture();
      authentication.signOut.mockResolvedValue({ kind: 'refused', reason });

      const machine = createSignOutMachine(authentication, effects);
      const actor = createActor(machine);
      actor.start();
      onTestFinished(() => {
        actor.stop();
      });

      actor.send({ type: 'submitted' });

      await vi.waitFor(() =>
        expect(actor.getSnapshot()).toMatchObject({
          value: 'ready',
          context: { failure: { kind: 'refused', reason } },
        })
      );
      expect(effects.afterSignOut).not.toHaveBeenCalled();
    }
  );

  it('records an unreachable server and clears the failure on retry', async () => {
    const { authentication, effects } = createAuthenticationFixture();
    authentication.signOut
      .mockResolvedValueOnce({ kind: 'serverUnreachable' })
      .mockResolvedValueOnce({ kind: 'succeeded' });

    const machine = createSignOutMachine(authentication, effects);
    const actor = createActor(machine);
    actor.start();
    onTestFinished(() => {
      actor.stop();
    });

    actor.send({ type: 'submitted' });

    await vi.waitFor(() =>
      expect(actor.getSnapshot()).toMatchObject({
        value: 'ready',
        context: { failure: { kind: 'serverUnreachable' } },
      })
    );
    expect(effects.afterSignOut).not.toHaveBeenCalled();

    actor.send({ type: 'submitted' });

    expect(actor.getSnapshot()).toMatchObject({ value: 'signingOut', context: { failure: null } });
    await vi.waitFor(() => expect(actor.getSnapshot().value).toBe('signedOut'));
  });

  it('ignores a second submit while a request is pending', async () => {
    const { authentication, effects } = createAuthenticationFixture();
    const { promise, answer } = holdAuthenticationAnswer();
    authentication.signOut.mockReturnValue(promise);

    const machine = createSignOutMachine(authentication, effects);
    const actor = createActor(machine);
    actor.start();
    onTestFinished(() => {
      actor.stop();
    });

    actor.send({ type: 'submitted' });
    actor.send({ type: 'submitted' });

    expect(actor.getSnapshot().value).toBe('signingOut');
    expect(authentication.signOut).toHaveBeenCalledTimes(1);

    answer({ kind: 'succeeded' });
    await vi.waitFor(() => expect(actor.getSnapshot().value).toBe('signedOut'));
    expect(effects.afterSignOut).toHaveBeenCalledTimes(1);
  });

  it('exposes the original unexpected error and leaves the request state', async () => {
    const { authentication, effects } = createAuthenticationFixture();
    const error = new Error('Unexpected failure');
    authentication.signOut.mockRejectedValue(error);

    const machine = createSignOutMachine(authentication, effects);
    const actor = createActor(machine);
    actor.start();
    onTestFinished(() => {
      actor.stop();
    });

    actor.send({ type: 'submitted' });

    await vi.waitFor(() =>
      expect(actor.getSnapshot()).toMatchObject({ value: 'ready', context: { failure: null } })
    );
    const { unexpectedError } = actor.getSnapshot().context;
    expect(unexpectedError?.error).toBe(error);
    expect(effects.afterSignOut).not.toHaveBeenCalled();
  });
});
