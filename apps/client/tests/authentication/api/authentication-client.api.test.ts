import { json } from 'node:stream/consumers';

import { describe, expect, it, onTestFinished, vi } from 'vitest';

import { AuthenticationClient } from '../../../src/authentication/api/authentication.client';
import { startHttpServer } from '../../_fixtures/http-server';

describe('authentication client', () => {
  it('sends sign-up, sign-in, and sign-out requests through Better Auth', async () => {
    const receive = vi.fn();
    const origin = await startHttpServer(async (request, response) => {
      receive(request.url, await json(request));
      response.setHeader('Content-Type', 'application/json');
      response.end('{"success":true}');
    });
    const authentication = new AuthenticationClient({ serverOrigin: origin });
    const { signal } = new AbortController();
    const credentials = { email: 'ada@example.com', password: 'a-long-test-password' };
    const account = { ...credentials, name: 'Ada' };

    await expect(authentication.signUp(account, signal)).resolves.toMatchObject({ error: null });
    await expect(authentication.signIn(credentials, signal)).resolves.toMatchObject({
      error: null,
    });
    await expect(authentication.signOut(signal)).resolves.toMatchObject({ error: null });
    expect(receive.mock.calls).toEqual([
      ['/api/auth/sign-up/email', account],
      ['/api/auth/sign-in/email', credentials],
      ['/api/auth/sign-out', {}],
    ]);
  });

  it('publishes the updated session after sign-in', async () => {
    vi.stubGlobal('window', {});
    onTestFinished(() => {
      vi.unstubAllGlobals();
    });
    const session = { user: { id: 'ada' }, session: { id: 'session' } };
    let signedIn = false;
    const origin = await startHttpServer((request, response) => {
      if (request.url === '/api/auth/sign-in/email') signedIn = true;
      response.setHeader('Content-Type', 'application/json');
      response.end(
        JSON.stringify(request.url === '/api/auth/get-session' ? (signedIn ? session : null) : {})
      );
    });
    const authentication = new AuthenticationClient({ serverOrigin: origin });
    const observed = vi.fn();
    onTestFinished(
      authentication.session.subscribe(() => observed(authentication.session.getSnapshot()))
    );
    await vi.waitFor(() =>
      expect(observed).toHaveBeenCalledWith(
        expect.objectContaining({ data: null, isPending: false, error: null })
      )
    );

    const credentials = { email: 'ada@example.com', password: 'a-long-test-password' };
    await authentication.signIn(credentials, new AbortController().signal);

    await vi.waitFor(() =>
      expect(observed).toHaveBeenCalledWith(
        expect.objectContaining({ data: session, isPending: false, error: null })
      )
    );
  });

  it('passes a sign-in cancellation through to fetch', async () => {
    const received = Promise.withResolvers<void>();
    const origin = await startHttpServer(() => received.resolve());
    const authentication = new AuthenticationClient({ serverOrigin: origin });
    const controller = new AbortController();
    const credentials = { email: 'ada@example.com', password: 'a-long-test-password' };

    const request = authentication.signIn(credentials, controller.signal);
    await received.promise;
    controller.abort();

    await expect(request).rejects.toMatchObject({ name: 'AbortError' });
  });

  it('applies the ten-second deadline to session requests', async () => {
    vi.stubGlobal('window', {});
    onTestFinished(() => {
      vi.unstubAllGlobals();
    });
    const origin = await startHttpServer(() => {});
    const platformTimeout = AbortSignal.timeout.bind(AbortSignal);
    const timeout = vi.spyOn(AbortSignal, 'timeout').mockImplementation(() => platformTimeout(25));
    onTestFinished(() => timeout.mockRestore());
    const authentication = new AuthenticationClient({ serverOrigin: origin });
    const observed = vi.fn();
    onTestFinished(
      authentication.session.subscribe(() => observed(authentication.session.getSnapshot()))
    );

    await vi.waitFor(() =>
      expect(observed).toHaveBeenCalledWith(
        expect.objectContaining({
          data: null,
          isPending: false,
          error: expect.objectContaining({ name: 'TimeoutError' }),
        })
      )
    );
    expect(timeout).toHaveBeenCalledWith(10_000);
  });
});
