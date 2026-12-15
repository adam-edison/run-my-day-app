import { describe, expect, it, onTestFinished } from 'vitest';

import { KeptInputClient } from '../../../src/authentication/api/kept-input.client';
import { RememberedSessionStateClient } from '../../../src/authentication/api/remembered-session-state.client';
import type { SessionState } from '../../../src/authentication/authentication.domain';
import { RememberedSignInFake } from '../../_fakes/authentication/remembered-sign-in.fake';
import { SessionFake } from '../../_fakes/authentication/session.fake';

describe('remembered session state client', () => {
  it('persists confirmed changes before notifying subscribers', () => {
    const session = new SessionFake('unconfirmed');
    const rememberedSignIn = new RememberedSignInFake();
    const client = new RememberedSessionStateClient(
      session,
      rememberedSignIn,
      new KeptInputClient()
    );
    const observed: { state: SessionState; saved: boolean }[] = [];
    const unsubscribe = client.subscribe(() => {
      const state = client.getSnapshot();
      const saved = rememberedSignIn.isSaved();
      observed.push({ state, saved });
    });
    onTestFinished(unsubscribe);

    expect(rememberedSignIn.saveCount).toBe(0);

    session.publish('signed-in');
    session.publish('signed-in');
    session.publish('unconfirmed');

    expect(rememberedSignIn.saveCount).toBe(1);

    session.publish('signed-out');

    expect(observed).toEqual([
      { state: 'signed-in', saved: true },
      { state: 'signed-in', saved: true },
      { state: 'unconfirmed', saved: true },
      { state: 'expired', saved: false },
    ]);
  });

  it('reports an expired session and keeps the typed input when a remembered sign-in ends', () => {
    const session = new SessionFake('signed-in');
    const rememberedSignIn = new RememberedSignInFake();
    const keptInput = new KeptInputClient();
    const client = new RememberedSessionStateClient(session, rememberedSignIn, keptInput);
    onTestFinished(client.subscribe(() => undefined));
    keptInput.keep('/tasks task-title', 'Call the bank');

    session.publish('signed-out');

    expect(client.getSnapshot()).toBe('expired');
    expect(rememberedSignIn.isSaved()).toBe(false);
    expect(rememberedSignIn.hasSignedIn()).toBe(true);
    expect(keptInput.read('/tasks task-title')).toBe('Call the bank');
  });

  it('reports an expired session in a second tab after the first tab saw it', () => {
    const session = new SessionFake('signed-in');
    const rememberedSignIn = new RememberedSignInFake();
    const client = new RememberedSessionStateClient(
      session,
      rememberedSignIn,
      new KeptInputClient()
    );
    onTestFinished(client.subscribe(() => undefined));
    rememberedSignIn.expire();

    session.publish('signed-out');

    expect(client.getSnapshot()).toBe('expired');
  });

  it('reports signed out and clears the typed input after a chosen sign-out', () => {
    const session = new SessionFake('signed-in');
    const rememberedSignIn = new RememberedSignInFake();
    const keptInput = new KeptInputClient();
    const client = new RememberedSessionStateClient(session, rememberedSignIn, keptInput);
    onTestFinished(client.subscribe(() => undefined));
    keptInput.keep('/tasks task-title', 'Call the bank');

    rememberedSignIn.remove();
    session.publish('signed-out');

    expect(client.getSnapshot()).toBe('signed-out');
    expect(keptInput.read('/tasks task-title')).toBeUndefined();
  });

  it('keeps the typed input when the same person signs in again', () => {
    const session = new SessionFake('signed-in', 'Ada', 'ada');
    const keptInput = new KeptInputClient();
    const client = new RememberedSessionStateClient(session, new RememberedSignInFake(), keptInput);
    onTestFinished(client.subscribe(() => undefined));
    session.publish('signed-out');
    keptInput.keep('/tasks task-title', 'Call the bank');

    session.publish('signed-in', 'ada');

    expect(client.getSnapshot()).toBe('signed-in');
    expect(keptInput.read('/tasks task-title')).toBe('Call the bank');
  });

  it('clears the typed input when a different person signs in', () => {
    const session = new SessionFake('signed-in', 'Ada', 'ada');
    const keptInput = new KeptInputClient();
    const client = new RememberedSessionStateClient(session, new RememberedSignInFake(), keptInput);
    onTestFinished(client.subscribe(() => undefined));
    session.publish('signed-out');
    keptInput.keep('/tasks task-title', 'Call the bank');

    session.publish('signed-in', 'lin');

    expect(keptInput.read('/tasks task-title')).toBeUndefined();
  });
});
