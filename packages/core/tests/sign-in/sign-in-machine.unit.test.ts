import { describe, expect, it } from 'vitest';

import { nextSignInStep } from '../../src/sign-in/sign-in.machine';

describe('nextSignInStep', () => {
  it('starts signing in and asks to send the credentials when every field is filled', () => {
    const credentials = { email: 'ada@example.com', password: 'a-long-test-password' };

    const step = nextSignInStep(
      { type: 'editing', failure: null },
      { type: 'submitted', credentials }
    );

    expect(step).toEqual({
      state: { type: 'signingIn' },
      effect: { type: 'sendSignIn', credentials },
    });
  });

  it('stays editing and lists the empty fields without sending anything', () => {
    const credentials = { email: '', password: '' };

    const step = nextSignInStep(
      { type: 'editing', failure: null },
      { type: 'submitted', credentials }
    );

    expect(step).toEqual({
      state: { type: 'editing', failure: { type: 'emptyFields', labels: ['Email', 'Password'] } },
      effect: { type: 'none' },
    });
  });

  it('ignores a second submit while signing in', () => {
    const credentials = { email: 'ada@example.com', password: 'a-long-test-password' };

    const step = nextSignInStep({ type: 'signingIn' }, { type: 'submitted', credentials });

    expect(step).toEqual({ state: { type: 'signingIn' }, effect: { type: 'none' } });
  });

  it('finishes signing in when the server accepts', () => {
    const step = nextSignInStep(
      { type: 'signingIn' },
      { type: 'answered', outcome: { type: 'succeeded' } }
    );

    expect(step).toEqual({ state: { type: 'signedIn' }, effect: { type: 'finishSignIn' } });
  });

  it('returns to editing with the reason when the server refuses', () => {
    const outcome = { type: 'refused' as const, reason: 'wrongCredentials' as const };

    const step = nextSignInStep({ type: 'signingIn' }, { type: 'answered', outcome });

    expect(step).toEqual({
      state: { type: 'editing', failure: outcome },
      effect: { type: 'none' },
    });
  });

  it('returns to editing when the server cannot be reached', () => {
    const outcome = { type: 'serverUnreachable' as const };

    const step = nextSignInStep({ type: 'signingIn' }, { type: 'answered', outcome });

    expect(step).toEqual({
      state: { type: 'editing', failure: outcome },
      effect: { type: 'none' },
    });
  });

  it('records an unexpected failure while signing in', () => {
    const error = new Error('Unexpected failure');

    const step = nextSignInStep({ type: 'signingIn' }, { type: 'failedUnexpectedly', error });

    expect(step).toEqual({ state: { type: 'crashed', error }, effect: { type: 'none' } });
  });

  it('ignores an answer that arrives after the screen was left', () => {
    const left = nextSignInStep({ type: 'signingIn' }, { type: 'left' });

    const step = nextSignInStep(left.state, { type: 'answered', outcome: { type: 'succeeded' } });

    expect(step).toEqual({ state: { type: 'left' }, effect: { type: 'none' } });
  });
});
