import type { IncomingMessage, ServerResponse } from 'node:http';
import { json } from 'node:stream/consumers';

import { describe, expect, it, onTestFinished, vi } from 'vitest';

import { AuthenticationClient } from '../../../src/authentication/api/authentication.client';
import { BetterAuthClient } from '../../../src/authentication/api/better-auth.client';
import { SessionStateClient } from '../../../src/authentication/api/session-state.client';
import { ServerConnectionClient } from '../../../src/server-connection/api/server-connection.client';
import { installBrowserWindow } from '../../_fixtures/authentication/browser-window';
import { startHttpServer } from '../../_fixtures/http-server';

describe('authentication client', () => {
  it('sends sign-up, sign-in, and sign-out requests through Better Auth', async () => {
    const receive = vi.fn();
    const origin = await startHttpServer(async (request, response) => {
      receive(request.url, await json(request));
      response.setHeader('Content-Type', 'application/json');
      response.end('{"success":true}');
    });
    const serverConnection = new ServerConnectionClient({ serverOrigin: origin });
    const betterAuth = new BetterAuthClient({ serverConnection });
    const authentication = new AuthenticationClient({ betterAuth });
    const { signal } = new AbortController();
    const credentials = { email: 'ada@example.com', password: 'a-long-test-password' };
    const account = { ...credentials, name: 'Ada' };

    await expect(authentication.signUp(account, signal)).resolves.toEqual({ type: 'succeeded' });
    await expect(authentication.signIn(credentials, signal)).resolves.toEqual({
      type: 'succeeded',
    });
    await expect(authentication.signOut(signal)).resolves.toEqual({ type: 'succeeded' });
    expect(receive.mock.calls).toEqual([
      ['/api/auth/sign-up/email', account],
      ['/api/auth/sign-in/email', credentials],
      ['/api/auth/sign-out', {}],
    ]);
  });

  it('publishes signed out before sign-in and signed in afterward', async () => {
    installBrowserWindow();
    const session = { user: { id: 'ada' }, session: { id: 'session' } };
    let signedIn = false;
    const origin = await startHttpServer((request, response) => {
      if (request.url === '/api/auth/sign-in/email') {
        signedIn = true;
      }

      response.setHeader('Content-Type', 'application/json');
      if (request.url === '/api/auth/get-session') {
        response.end(JSON.stringify(signedIn ? session : null));
        return;
      }

      response.end('{}');
    });
    const serverConnection = new ServerConnectionClient({ serverOrigin: origin });
    const betterAuth = new BetterAuthClient({ serverConnection });
    const authentication = new AuthenticationClient({ betterAuth });
    const sessionState = new SessionStateClient({ betterAuth });
    const observed = vi.fn();

    function observeSession(): void {
      observed(sessionState.getSnapshot());
    }

    onTestFinished(sessionState.subscribe(observeSession));

    await vi.waitFor(() => expect(observed).toHaveBeenCalledWith('signed-out'));

    const credentials = { email: 'ada@example.com', password: 'a-long-test-password' };
    await authentication.signIn(credentials, new AbortController().signal);

    await vi.waitFor(() => expect(observed).toHaveBeenCalledWith('signed-in'));
  });

  it.each([
    { code: 'INVALID_EMAIL_OR_PASSWORD', reason: 'wrongCredentials' },
    { code: 'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL', reason: 'accountExists' },
    { code: 'UNRECOGNIZED_CODE', reason: 'other' },
    { code: undefined, reason: 'other' },
  ])('reports $reason when Better Auth returns code $code', async function ({ code, reason }) {
    function refuseRequest(_request: IncomingMessage, response: ServerResponse): void {
      response.writeHead(400, { 'Content-Type': 'application/json' });
      response.end(JSON.stringify({ code, message: 'The request was refused' }));
    }

    const origin = await startHttpServer(refuseRequest);
    const serverConnection = new ServerConnectionClient({ serverOrigin: origin });
    const betterAuth = new BetterAuthClient({ serverConnection });
    const authentication = new AuthenticationClient({ betterAuth });

    await expect(authentication.signOut()).resolves.toEqual({ type: 'refused', reason });
  });

  it('reports that the server is unreachable when the sign-out connection drops', async function () {
    const origin = await startHttpServer(function dropConnection(request) {
      request.socket.destroy();
    });
    const serverConnection = new ServerConnectionClient({ serverOrigin: origin });
    const betterAuth = new BetterAuthClient({ serverConnection });
    const authentication = new AuthenticationClient({ betterAuth });

    await expect(authentication.signOut()).resolves.toEqual({ type: 'serverUnreachable' });
  });

  it('passes a sign-in cancellation through to fetch', async () => {
    const received = Promise.withResolvers<void>();
    const origin = await startHttpServer(() => received.resolve());
    const serverConnection = new ServerConnectionClient({ serverOrigin: origin });
    const betterAuth = new BetterAuthClient({ serverConnection });
    const authentication = new AuthenticationClient({ betterAuth });
    const controller = new AbortController();
    const credentials = { email: 'ada@example.com', password: 'a-long-test-password' };

    const request = authentication.signIn(credentials, controller.signal);
    await received.promise;
    controller.abort();

    await expect(request).rejects.toMatchObject({ name: 'AbortError' });
    await expect(request).rejects.toBe(controller.signal.reason);
  });

  it('passes an unexpected sign-out error through unchanged', async function () {
    const serverConnection = new ServerConnectionClient({ serverOrigin: 'http://127.0.0.1' });
    const error = new Error('Unexpected failure');
    vi.spyOn(serverConnection, 'fetch').mockRejectedValueOnce(error);
    const betterAuth = new BetterAuthClient({ serverConnection });
    const authentication = new AuthenticationClient({ betterAuth });

    await expect(authentication.signOut()).rejects.toBe(error);
  });

  it('reports an unauthorized session check as signed out', async () => {
    installBrowserWindow();
    const origin = await startHttpServer((_request, response) => {
      response.writeHead(401, { 'Content-Type': 'application/json' });
      response.end(JSON.stringify({ message: 'Unauthorized' }));
    });
    const serverConnection = new ServerConnectionClient({ serverOrigin: origin });
    const betterAuth = new BetterAuthClient({ serverConnection });
    const sessionState = new SessionStateClient({ betterAuth });
    const observed = vi.fn();

    function observeSession(): void {
      observed(sessionState.getSnapshot());
    }

    onTestFinished(sessionState.subscribe(observeSession));

    await vi.waitFor(() => expect(observed).toHaveBeenCalledWith('signed-out'));
  });

  it('reports an unconfirmed session when a refresh fails after sign-in', async () => {
    installBrowserWindow();
    let signInCount = 0;
    const origin = await startHttpServer((request, response) => {
      response.setHeader('Content-Type', 'application/json');
      if (request.url === '/api/auth/sign-in/email') {
        signInCount += 1;
      }
      if (request.url === '/api/auth/get-session' && signInCount === 2) {
        response.writeHead(503);
        response.end(JSON.stringify({ message: 'Service unavailable' }));
        return;
      }
      const session = { user: { id: 'ada' }, session: { id: 'session' } };
      response.end(JSON.stringify(signInCount === 0 ? null : session));
    });
    const serverConnection = new ServerConnectionClient({ serverOrigin: origin });
    const betterAuth = new BetterAuthClient({ serverConnection });
    const authentication = new AuthenticationClient({ betterAuth });
    const sessionState = new SessionStateClient({ betterAuth });
    const observed = vi.fn();

    function observeSession(): void {
      observed(sessionState.getSnapshot());
    }

    onTestFinished(sessionState.subscribe(observeSession));

    await vi.waitFor(() => expect(observed).toHaveBeenCalledWith('signed-out'));
    const credentials = { email: 'ada@example.com', password: 'a-long-test-password' };

    await authentication.signIn(credentials);

    await vi.waitFor(() => expect(observed).toHaveBeenLastCalledWith('signed-in'));

    await authentication.signIn(credentials);

    await vi.waitFor(() => expect(observed).toHaveBeenLastCalledWith('unconfirmed'));
  });

  it('marks a confirmed session unconfirmed when a refresh reaches the deadline', async () => {
    installBrowserWindow();
    let holdSessionRequest = false;
    const closed = Promise.withResolvers<void>();
    const session = { user: { id: 'ada' }, session: { id: 'session' } };
    const origin = await startHttpServer((request, response) => {
      if (request.url === '/api/auth/get-session' && holdSessionRequest) {
        response.once('close', closed.resolve);
        return;
      }
      if (request.url === '/api/auth/sign-in/email') {
        holdSessionRequest = true;
      }
      response.setHeader('Content-Type', 'application/json');
      response.end(JSON.stringify(session));
    });
    const platformTimeout = AbortSignal.timeout.bind(AbortSignal);
    const timeout = vi
      .spyOn(AbortSignal, 'timeout')
      .mockImplementation(milliseconds => platformTimeout(holdSessionRequest ? 50 : milliseconds));
    onTestFinished(() => timeout.mockRestore());
    const serverConnection = new ServerConnectionClient({ serverOrigin: origin });
    const betterAuth = new BetterAuthClient({ serverConnection });
    const authentication = new AuthenticationClient({ betterAuth });
    const sessionState = new SessionStateClient({ betterAuth });
    const observed = vi.fn();

    function observeSession(): void {
      observed(sessionState.getSnapshot());
    }

    onTestFinished(sessionState.subscribe(observeSession));

    await vi.waitFor(() => expect(observed).toHaveBeenLastCalledWith('signed-in'));
    observed.mockClear();
    timeout.mockClear();

    await authentication.signIn({ email: 'ada@example.com', password: 'a-long-test-password' });
    await closed.promise;

    await vi.waitFor(() => expect(observed).toHaveBeenLastCalledWith('unconfirmed'));
    expect(timeout.mock.calls).toEqual([[10_000], [10_000]]);
  });
});
