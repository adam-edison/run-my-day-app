import { EventEmitter, once } from 'node:events';
import { json } from 'node:stream/consumers';

import { describe, expect, it, onTestFinished, vi } from 'vitest';

import { AuthenticationClient } from '../../src/authentication/authentication.client';
import { startHttpServer } from '../_fixtures/http-server';

describe('authentication client', () => {
  it('sends sign-up, sign-in, and sign-out requests through Better Auth', async () => {
    const receive = vi.fn();
    const origin = await startHttpServer(async (request, response) => {
      receive(request.url, await json(request));
      response.setHeader('Content-Type', 'application/json');
      response.end('{"success":true}');
    });
    const authentication = new AuthenticationClient(origin);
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
    const session = { user: { id: 'ada' }, session: { id: 'session' } };
    const origin = await startHttpServer((request, response) => {
      response.setHeader('Content-Type', 'application/json');
      response.end(JSON.stringify(request.url === '/api/auth/get-session' ? session : {}));
    });
    const authentication = new AuthenticationClient(origin);
    const onChange = vi.fn();
    onTestFinished(authentication.session.subscribe(onChange));
    expect(authentication.session.getSnapshot()).toMatchObject({ data: null, isPending: true });

    const credentials = { email: 'ada@example.com', password: 'a-long-test-password' };
    await authentication.signIn(credentials, new AbortController().signal);

    await vi.waitFor(() => {
      expect(onChange).toHaveBeenCalled();
      expect(authentication.session.getSnapshot()).toMatchObject({
        data: session,
        isPending: false,
        error: null,
      });
    });
  });

  it('passes a sign-in cancellation through to fetch', async () => {
    const events = new EventEmitter();
    const origin = await startHttpServer(() => events.emit('request'));
    const authentication = new AuthenticationClient(origin);
    const controller = new AbortController();
    const credentials = { email: 'ada@example.com', password: 'a-long-test-password' };

    const received = once(events, 'request');
    const request = authentication.signIn(credentials, controller.signal);
    await received;
    controller.abort();

    await expect(request).rejects.toMatchObject({ name: 'AbortError' });
  });
});
