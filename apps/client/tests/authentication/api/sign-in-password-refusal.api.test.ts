import { describe, expect, it } from 'vitest';

import { ContractVersionCheckClient } from '../../../src/app-update/api/contract-version-check.client';
import { AuthenticationClient } from '../../../src/authentication/api/authentication.client';
import { BetterAuthClient } from '../../../src/authentication/api/better-auth.client';
import { ServerConnectionClient } from '../../../src/server-connection/api/server-connection.client';
import { startHttpServer } from '../../_fixtures/http-server';

describe('sign-in password refusal', () => {
  it('reports wrong credentials when sign-in returns PASSWORD_TOO_LONG', async () => {
    const origin = await startHttpServer((_request, response) => {
      response.writeHead(400, { 'Content-Type': 'application/json' });
      const body = JSON.stringify({ code: 'PASSWORD_TOO_LONG', message: 'Password too long' });
      response.end(body);
    });
    const serverConnection = new ServerConnectionClient({
      serverOrigin: origin,
      requestTimeoutMilliseconds: 10_000,
      contractVersionCheck: new ContractVersionCheckClient(),
    });
    const betterAuth = new BetterAuthClient({ serverConnection });
    const authentication = new AuthenticationClient({ betterAuth });
    const credentials = { email: 'ada@example.com', password: 'x'.repeat(129) };

    await expect(authentication.signIn(credentials)).resolves.toEqual({
      type: 'refused',
      reason: 'wrongCredentials',
    });
  });
});
