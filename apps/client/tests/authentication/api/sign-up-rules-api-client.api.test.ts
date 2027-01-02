import { describe, expect, it } from 'vitest';

import { ContractVersionCheckClient } from '../../../src/app-update/api/contract-version-check.client';
import { SignUpRulesApiClient } from '../../../src/authentication/api/sign-up-rules-api.client';
import { ServerConnectionClient } from '../../../src/server-connection/api/server-connection.client';
import { startHttpServer } from '../../_fixtures/http-server';

describe('sign-up rules API client', () => {
  it.each([true, false])(
    'reports %s when the server answers that for the need of a code',
    async needsInvitationCode => {
      const origin = await startHttpServer((_request, response) => {
        response.setHeader('Content-Type', 'application/json');
        response.end(JSON.stringify({ json: { needsInvitationCode } }));
      });
      const signUpRulesApi = new SignUpRulesApiClient({
        serverConnection: new ServerConnectionClient({
          serverOrigin: origin,
          requestTimeoutMilliseconds: 10_000,
          contractVersionCheck: new ContractVersionCheckClient(),
        }),
      });
      const { signal } = new AbortController();

      await expect(signUpRulesApi.readRules(signal)).resolves.toEqual({ needsInvitationCode });
    }
  );

  it('reports that no code is needed when the server cannot be reached', async () => {
    const origin = await startHttpServer(request => request.socket.destroy());
    const signUpRulesApi = new SignUpRulesApiClient({
      serverConnection: new ServerConnectionClient({
        serverOrigin: origin,
        requestTimeoutMilliseconds: 10_000,
        contractVersionCheck: new ContractVersionCheckClient(),
      }),
    });
    const { signal } = new AbortController();

    await expect(signUpRulesApi.readRules(signal)).resolves.toEqual({
      needsInvitationCode: false,
    });
  });

  it.each([429, 500, 502])('reports that no code is needed after the error %i', async status => {
    const origin = await startHttpServer((_request, response) => {
      response.statusCode = status;
      response.end();
    });
    const signUpRulesApi = new SignUpRulesApiClient({
      serverConnection: new ServerConnectionClient({
        serverOrigin: origin,
        requestTimeoutMilliseconds: 10_000,
        contractVersionCheck: new ContractVersionCheckClient(),
      }),
    });
    const { signal } = new AbortController();

    await expect(signUpRulesApi.readRules(signal)).resolves.toEqual({
      needsInvitationCode: false,
    });
  });
});
