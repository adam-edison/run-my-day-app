import { describe, expect, it, onTestFinished, vi } from 'vitest';

import { AuthenticationClient } from '../../../src/authentication/api/authentication.client';
import { BetterAuthClient } from '../../../src/authentication/api/better-auth.client';
import { SessionStateClient } from '../../../src/authentication/api/session-state.client';
import { ContractVersionCheckClient } from '../../../src/app-update/api/contract-version-check.client';
import { ServerConnectionClient } from '../../../src/server-connection/api/server-connection.client';
import { installBrowserWindow } from '../../_fixtures/authentication/browser-window';
import { startHttpServer } from '../../_fixtures/http-server';

describe('session state client', () => {
  it('reports the session as unconfirmed when a refresh reaches the deadline', async () => {
    installBrowserWindow();
    let holdSessionRequest = false;
    const closed = Promise.withResolvers<void>();
    const session = { user: { id: 'ada' }, session: { id: 'session' } };
    const origin = await startHttpServer(function leaveSessionRefreshUnanswered(request, response) {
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
    const serverConnection = new ServerConnectionClient({
      serverOrigin: origin,
      requestTimeoutMilliseconds: 200,
      contractVersionCheck: new ContractVersionCheckClient(),
    });
    const betterAuth = new BetterAuthClient({ serverConnection });
    const authentication = new AuthenticationClient({ betterAuth });
    const sessionState = new SessionStateClient({ betterAuth });
    const observed = vi.fn();

    const unsubscribe = sessionState.subscribe(() => {
      const session = sessionState.getSnapshot();
      observed(session);
    });

    onTestFinished(unsubscribe);

    await vi.waitFor(() => expect(observed).toHaveBeenLastCalledWith('signed-in'));

    const credentials = { email: 'ada@example.com', password: 'a-long-test-password' };
    await expect(authentication.signIn(credentials)).resolves.toEqual({ type: 'succeeded' });
    await closed.promise;

    await vi.waitFor(() => expect(observed).toHaveBeenLastCalledWith('unconfirmed'));
  });
});
