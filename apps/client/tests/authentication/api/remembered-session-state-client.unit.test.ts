import { describe, expect, it, onTestFinished } from 'vitest';

import { RememberedSessionStateClient } from '../../../src/authentication/api/remembered-session-state.client';
import type { SessionState } from '../../../src/authentication/authentication.domain';
import { RememberedSignInFake } from '../../_fakes/authentication/remembered-sign-in.fake';
import { SessionFake } from '../../_fakes/authentication/session.fake';

describe('remembered session state client', () => {
  it('persists confirmed changes before notifying subscribers', () => {
    const session = new SessionFake('unconfirmed');
    const rememberedSignIn = new RememberedSignInFake();
    const client = new RememberedSessionStateClient(session, rememberedSignIn);
    const observed: { state: SessionState; saved: boolean }[] = [];
    const unsubscribe = client.subscribe(() => {
      const state = client.getSnapshot();
      const saved = rememberedSignIn.isSaved();
      observed.push({ state, saved });
    });
    onTestFinished(unsubscribe);

    expect(rememberedSignIn.saveCount).toBe(0);
    expect(rememberedSignIn.removeCount).toBe(0);

    session.publish('signed-in');
    session.publish('signed-in');
    session.publish('unconfirmed');

    expect(rememberedSignIn.saveCount).toBe(1);
    expect(rememberedSignIn.removeCount).toBe(0);

    session.publish('signed-out');

    expect(rememberedSignIn.removeCount).toBe(1);
    expect(observed).toEqual([
      { state: 'signed-in', saved: true },
      { state: 'signed-in', saved: true },
      { state: 'unconfirmed', saved: true },
      { state: 'signed-out', saved: false },
    ]);
  });
});
