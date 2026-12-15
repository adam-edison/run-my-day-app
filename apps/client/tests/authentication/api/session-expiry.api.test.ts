import { describe, expect, it, onTestFinished, vi } from 'vitest';

import { BetterAuthClient } from '../../../src/authentication/api/better-auth.client';
import { KeptInputClient } from '../../../src/authentication/api/kept-input.client';
import { RememberedSessionStateClient } from '../../../src/authentication/api/remembered-session-state.client';
import { SessionStateClient } from '../../../src/authentication/api/session-state.client';
import { ContractVersionCheckClient } from '../../../src/app-update/api/contract-version-check.client';
import { ServerConnectionClient } from '../../../src/server-connection/api/server-connection.client';
import { TaskApiClient } from '../../../src/task/api/task-api.client';
import { RememberedSignInFake } from '../../_fakes/authentication/remembered-sign-in.fake';
import { installBrowserWindow } from '../../_fixtures/authentication/browser-window';
import { startHttpServer } from '../../_fixtures/http-server';

describe('session expiry', () => {
  it('reports an expired session when a task request gets 401 and the session check finds none', async () => {
    installBrowserWindow();
    let isSessionActive = true;
    const origin = await startHttpServer((request, response) => {
      response.setHeader('Content-Type', 'application/json');

      if (request.url === '/api/auth/get-session') {
        const session = { user: { id: 'ada', name: 'Ada' }, session: { id: 'session' } };
        response.end(JSON.stringify(isSessionActive ? session : null));
        return;
      }

      response.statusCode = 401;
      const error = { defined: false, code: 'UNAUTHORIZED', status: 401, message: 'Unauthorized' };
      response.end(JSON.stringify({ json: error }));
    });
    const serverConnection = new ServerConnectionClient({
      serverOrigin: origin,
      requestTimeoutMilliseconds: 10_000,
      contractVersionCheck: new ContractVersionCheckClient(),
    });
    const betterAuth = new BetterAuthClient({ serverConnection });
    const session = new SessionStateClient({ betterAuth });
    onTestFinished(serverConnection.onUnauthorized(() => session.recheck()));
    const sessionState = new RememberedSessionStateClient(
      session,
      new RememberedSignInFake(),
      new KeptInputClient()
    );
    const taskApi = new TaskApiClient({ serverConnection });
    const observed = vi.fn();
    onTestFinished(sessionState.subscribe(() => observed(sessionState.getSnapshot())));
    await vi.waitFor(() => expect(observed).toHaveBeenCalledWith('signed-in'));

    isSessionActive = false;
    const result = await taskApi.createTask({ title: 'Pay rent' }, new AbortController().signal);

    expect(result).toEqual({ type: 'rejected', rejection: 'unauthorized' });
    await vi.waitFor(() => expect(observed).toHaveBeenLastCalledWith('expired'));
  });

  it('leaves the session alone when a sign-in request gets 401', async () => {
    const origin = await startHttpServer((_request, response) => {
      response.writeHead(401, { 'Content-Type': 'application/json' });
      response.end(JSON.stringify({ code: 'INVALID_EMAIL_OR_PASSWORD' }));
    });
    const serverConnection = new ServerConnectionClient({
      serverOrigin: origin,
      requestTimeoutMilliseconds: 10_000,
      contractVersionCheck: new ContractVersionCheckClient(),
    });
    const onUnauthorized = vi.fn();
    onTestFinished(serverConnection.onUnauthorized(onUnauthorized));

    const response = await serverConnection.fetch(new URL('/api/auth/sign-in/email', origin));

    expect(response.status).toBe(401);
    expect(onUnauthorized).not.toHaveBeenCalled();
  });
});
