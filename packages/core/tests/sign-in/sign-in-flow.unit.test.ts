import { describe, expect, it, vi } from 'vitest';

import { SignInFlow } from '../../src/sign-in/sign-in';
import {
  createAuthenticationFixture,
  holdAuthenticationAnswer,
} from '../_fixtures/authentication.fixture';

describe('SignInFlow', () => {
  it('sends the credentials and runs the sign-in effect when the server accepts', async () => {
    const { authentication, effects } = createAuthenticationFixture();
    authentication.signIn.mockResolvedValue({ type: 'succeeded' });
    const flow = new SignInFlow(authentication, effects);
    const credentials = { email: 'ada@example.com', password: 'a-long-test-password' };
    flow.open();

    flow.submit(credentials);

    expect(authentication.signIn).toHaveBeenCalledExactlyOnceWith(
      credentials,
      expect.any(AbortSignal)
    );
    await vi.waitFor(() => expect(flow.getState()).toEqual({ type: 'signedIn' }));
    expect(effects.afterSignIn).toHaveBeenCalledTimes(1);
  });

  it('sends one request when the user submits twice while signing in', async () => {
    const { authentication, effects } = createAuthenticationFixture();
    const { promise, answer } = holdAuthenticationAnswer();
    authentication.signIn.mockReturnValue(promise);
    const flow = new SignInFlow(authentication, effects);
    const credentials = { email: 'ada@example.com', password: 'a-long-test-password' };
    flow.open();

    flow.submit(credentials);
    flow.submit(credentials);

    expect(authentication.signIn).toHaveBeenCalledTimes(1);

    answer({ type: 'succeeded' });
    await vi.waitFor(() => expect(flow.getState()).toEqual({ type: 'signedIn' }));
  });

  it('cancels the request and ignores its answer when the screen closes', async () => {
    const { authentication, effects } = createAuthenticationFixture();
    const { promise, answer } = holdAuthenticationAnswer();
    authentication.signIn.mockReturnValue(promise);
    const flow = new SignInFlow(authentication, effects);
    const credentials = { email: 'ada@example.com', password: 'a-long-test-password' };
    flow.open();
    flow.submit(credentials);
    const [, signal] = authentication.signIn.mock.calls[0] ?? [];

    flow.close();
    answer({ type: 'succeeded' });
    await promise;

    expect(signal?.aborted).toBe(true);
    expect(flow.getState()).toEqual({ type: 'left' });
    expect(effects.afterSignIn).not.toHaveBeenCalled();
  });

  it('records an unexpected failure so the screen can show the error', async () => {
    const { authentication, effects } = createAuthenticationFixture();
    const error = new Error('Unexpected failure');
    authentication.signIn.mockRejectedValue(error);
    const flow = new SignInFlow(authentication, effects);
    const credentials = { email: 'ada@example.com', password: 'a-long-test-password' };
    flow.open();

    flow.submit(credentials);

    await vi.waitFor(() => expect(flow.getState()).toEqual({ type: 'crashed', error }));
  });

  it('starts fresh when the screen opens again', () => {
    const { authentication, effects } = createAuthenticationFixture();
    const flow = new SignInFlow(authentication, effects);
    flow.open();
    flow.submit({ email: '', password: '' });
    flow.close();

    flow.open();

    expect(flow.getState()).toEqual({ type: 'editing', failure: null });
  });
});
