import { describe, expect, it } from 'vitest';

import { SessionStateClient } from '../../../src/authentication/api/session-state.client';
import { createBetterAuthFake } from '../../_fixtures/authentication/better-auth.fake';

describe('session state client', function () {
  it('reports a confirmed session as signed in', function () {
    const betterAuth = createBetterAuthFake({
      data: { user: { id: 'ada' } },
      isPending: false,
      error: null,
    });
    const sessionState = new SessionStateClient({ betterAuth });

    expect(sessionState.getSnapshot()).toBe('signed-in');
  });

  it('keeps a confirmed session signed in during a refresh', function () {
    const betterAuth = createBetterAuthFake({
      data: { user: { id: 'ada' } },
      isPending: true,
      error: null,
    });
    const sessionState = new SessionStateClient({ betterAuth });

    expect(sessionState.getSnapshot()).toBe('signed-in');
  });

  it('reports a completed check without a session as signed out', function () {
    const betterAuth = createBetterAuthFake({ data: null, isPending: false, error: null });
    const sessionState = new SessionStateClient({ betterAuth });

    expect(sessionState.getSnapshot()).toBe('signed-out');
  });

  it('reports an unauthorized check as signed out even with cached session data', function () {
    const betterAuth = createBetterAuthFake({
      data: { user: { id: 'ada' } },
      isPending: false,
      error: { status: 401 },
    });
    const sessionState = new SessionStateClient({ betterAuth });

    expect(sessionState.getSnapshot()).toBe('signed-out');
  });

  it('reports an unavailable snapshot as unconfirmed', function () {
    const betterAuth = createBetterAuthFake(undefined);
    const sessionState = new SessionStateClient({ betterAuth });

    expect(sessionState.getSnapshot()).toBe('unconfirmed');
  });

  it('reports a pending check without a session as unconfirmed', function () {
    const betterAuth = createBetterAuthFake({ data: null, isPending: true, error: null });
    const sessionState = new SessionStateClient({ betterAuth });

    expect(sessionState.getSnapshot()).toBe('unconfirmed');
  });

  it('reports a failed check as unconfirmed even with cached session data', function () {
    const betterAuth = createBetterAuthFake({
      data: { user: { id: 'ada' } },
      isPending: false,
      error: { status: 503 },
    });
    const sessionState = new SessionStateClient({ betterAuth });

    expect(sessionState.getSnapshot()).toBe('unconfirmed');
  });
});
