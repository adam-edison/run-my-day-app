import { describe, expect, it } from 'vitest';

import { nextSignInStep } from '../../src/sign-in/sign-in.machine';

describe('nextSignInStep', () => {
  it('starts signing in and asks to send the credentials when every field is filled', () => {
    const credentials = { email: 'ada@example.com', password: 'a-long-test-password' };

    const step = nextSignInStep(
      { name: 'editing', failure: null },
      { type: 'submitted', credentials }
    );

    expect(step).toEqual({
      state: { name: 'signingIn' },
      effect: { kind: 'sendSignIn', credentials },
    });
  });

  it('stays editing and lists the empty fields without sending anything', () => {
    const credentials = { email: '', password: '' };

    const step = nextSignInStep(
      { name: 'editing', failure: null },
      { type: 'submitted', credentials }
    );

    expect(step).toEqual({
      state: { name: 'editing', failure: { kind: 'emptyFields', labels: ['Email', 'Password'] } },
      effect: { kind: 'none' },
    });
  });

  it('ignores a second submit while signing in', () => {
    const credentials = { email: 'ada@example.com', password: 'a-long-test-password' };

    const step = nextSignInStep({ name: 'signingIn' }, { type: 'submitted', credentials });

    expect(step).toEqual({ state: { name: 'signingIn' }, effect: { kind: 'none' } });
  });

  it('finishes signing in when the server accepts', () => {
    const step = nextSignInStep(
      { name: 'signingIn' },
      { type: 'answered', outcome: { kind: 'succeeded' } }
    );

    expect(step).toEqual({ state: { name: 'signedIn' }, effect: { kind: 'finishSignIn' } });
  });

  it('returns to editing with the reason when the server refuses', () => {
    const outcome = { kind: 'refused' as const, reason: 'wrongCredentials' as const };

    const step = nextSignInStep({ name: 'signingIn' }, { type: 'answered', outcome });

    expect(step).toEqual({
      state: { name: 'editing', failure: outcome },
      effect: { kind: 'none' },
    });
  });

  it('returns to editing when the server cannot be reached', () => {
    const outcome = { kind: 'serverUnreachable' as const };

    const step = nextSignInStep({ name: 'signingIn' }, { type: 'answered', outcome });

    expect(step).toEqual({
      state: { name: 'editing', failure: outcome },
      effect: { kind: 'none' },
    });
  });

  it('records an unexpected failure while signing in', () => {
    const error = new Error('Unexpected failure');

    const step = nextSignInStep({ name: 'signingIn' }, { type: 'failedUnexpectedly', error });

    expect(step).toEqual({ state: { name: 'crashed', error }, effect: { kind: 'none' } });
  });

  it('ignores an answer that arrives after the screen was left', () => {
    const left = nextSignInStep({ name: 'signingIn' }, { type: 'left' });

    const step = nextSignInStep(left.state, { type: 'answered', outcome: { kind: 'succeeded' } });

    expect(step).toEqual({ state: { name: 'left' }, effect: { kind: 'none' } });
  });
});
