import { describe, expect, it } from 'vitest';

import { SessionStateClient } from '../../../src/authentication/api/session-state.client';
import { BetterAuthFake } from '../../_fakes/authentication/better-auth.fake';

describe('session state client', function () {
  it('reports a confirmed session as signed in', function () {
    const betterAuth = new BetterAuthFake({
      data: { user: { name: 'Ada' } },
      isPending: false,
      error: null,
    });
    const sessionState = new SessionStateClient({ betterAuth });

    const state = sessionState.getSnapshot();

    expect(state).toBe('signed-in');
  });

  it('keeps a confirmed session signed in during a refresh', function () {
    const betterAuth = new BetterAuthFake({
      data: { user: { name: 'Ada' } },
      isPending: true,
      error: null,
    });
    const sessionState = new SessionStateClient({ betterAuth });

    const state = sessionState.getSnapshot();

    expect(state).toBe('signed-in');
  });

  it("reports the signed-in user's name", function () {
    const betterAuth = new BetterAuthFake({
      data: { user: { name: 'Ada' } },
      isPending: false,
      error: null,
    });
    const sessionState = new SessionStateClient({ betterAuth });

    const name = sessionState.getUserName();

    expect(name).toBe('Ada');
  });

  it('reports an empty name without a session', function () {
    const betterAuth = new BetterAuthFake({ data: null, isPending: false, error: null });
    const sessionState = new SessionStateClient({ betterAuth });

    const name = sessionState.getUserName();

    expect(name).toBe('');
  });

  it('reports a completed check without a session as signed out', function () {
    const betterAuth = new BetterAuthFake({ data: null, isPending: false, error: null });
    const sessionState = new SessionStateClient({ betterAuth });

    const state = sessionState.getSnapshot();

    expect(state).toBe('signed-out');
  });

  it('reports an unauthorized check as signed out even with cached session data', function () {
    const betterAuth = new BetterAuthFake({
      data: { user: { name: 'Ada' } },
      isPending: false,
      error: { status: 401 },
    });
    const sessionState = new SessionStateClient({ betterAuth });

    const state = sessionState.getSnapshot();

    expect(state).toBe('signed-out');
  });

  it('reports an unavailable snapshot as unconfirmed', function () {
    const betterAuth = new BetterAuthFake(undefined);
    const sessionState = new SessionStateClient({ betterAuth });

    const state = sessionState.getSnapshot();

    expect(state).toBe('unconfirmed');
  });

  it('reports a pending check without a session as unconfirmed', function () {
    const betterAuth = new BetterAuthFake({ data: null, isPending: true, error: null });
    const sessionState = new SessionStateClient({ betterAuth });

    const state = sessionState.getSnapshot();

    expect(state).toBe('unconfirmed');
  });

  it('reports a failed check as unconfirmed even with cached session data', function () {
    const betterAuth = new BetterAuthFake({
      data: { user: { name: 'Ada' } },
      isPending: false,
      error: { status: 503 },
    });
    const sessionState = new SessionStateClient({ betterAuth });

    const state = sessionState.getSnapshot();

    expect(state).toBe('unconfirmed');
  });

  it('reports a session that ends after a sign-in as expired', function () {
    const betterAuth = new BetterAuthFake({
      data: { user: { name: 'Ada' } },
      isPending: false,
      error: null,
    });
    const sessionState = new SessionStateClient({ betterAuth });
    const before = sessionState.getSnapshot();

    betterAuth.endSession();
    const after = sessionState.getSnapshot();

    expect(before).toBe('signed-in');
    expect(after).toBe('expired');
  });

  it('asks Better Auth to check the session again', function () {
    const betterAuth = new BetterAuthFake({
      data: { user: { name: 'Ada' } },
      isPending: false,
      error: null,
    });
    const sessionState = new SessionStateClient({ betterAuth });

    sessionState.recheck();

    expect(betterAuth.notifiedSignals).toEqual(['$sessionSignal']);
  });
});
