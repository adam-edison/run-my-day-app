import { describe, expect, it } from 'vitest';

import { ContractVersionCheckClient } from '../../../src/app-update/api/contract-version-check.client';
import { ServerConnectionClient } from '../../../src/server-connection/api/server-connection.client';
import { HealthApiClient } from '../../../src/health/api/health-api.client';
import { startHttpServer, startUnresponsiveHttpServer } from '../../_fixtures/http-server';

describe('health API client', () => {
  it('reports the version from the server', async () => {
    const origin = await startHttpServer((_request, response) => {
      response.setHeader('Content-Type', 'application/json');
      response.end(JSON.stringify({ json: { status: 'ok', version: '1.2.3' } }));
    });
    const healthApi = new HealthApiClient({
      serverConnection: new ServerConnectionClient({
        serverOrigin: origin,
        requestTimeoutMilliseconds: 10_000,
        contractVersionCheck: new ContractVersionCheckClient(),
      }),
    });
    const { signal } = new AbortController();

    await expect(healthApi.checkHealth(signal)).resolves.toEqual({
      type: 'running',
      version: '1.2.3',
    });
  });

  it('rejects a malformed health response', async () => {
    const origin = await startHttpServer((_request, response) => {
      response.setHeader('Content-Type', 'application/json');
      response.end(JSON.stringify({ json: { status: 'ok', version: 123 } }));
    });
    const healthApi = new HealthApiClient({
      serverConnection: new ServerConnectionClient({
        serverOrigin: origin,
        requestTimeoutMilliseconds: 10_000,
        contractVersionCheck: new ContractVersionCheckClient(),
      }),
    });

    await expect(healthApi.checkHealth(new AbortController().signal)).rejects.toMatchObject({
      issues: [expect.objectContaining({ path: ['version'] })],
    });
  });

  it('rejects when the server answers with an error', async () => {
    const origin = await startHttpServer((_request, response) => {
      response.statusCode = 500;
      response.end();
    });
    const healthApi = new HealthApiClient({
      serverConnection: new ServerConnectionClient({
        serverOrigin: origin,
        requestTimeoutMilliseconds: 10_000,
        contractVersionCheck: new ContractVersionCheckClient(),
      }),
    });

    await expect(healthApi.checkHealth(new AbortController().signal)).rejects.toThrow();
  });

  it('reports the server unreachable after a network error', async () => {
    const origin = await startHttpServer(request => request.socket.destroy());
    const healthApi = new HealthApiClient({
      serverConnection: new ServerConnectionClient({
        serverOrigin: origin,
        requestTimeoutMilliseconds: 10_000,
        contractVersionCheck: new ContractVersionCheckClient(),
      }),
    });
    const { signal } = new AbortController();

    await expect(healthApi.checkHealth(signal)).resolves.toEqual({ type: 'unreachable' });
  });

  it('reports the server unreachable when the server does not answer before the deadline', async () => {
    const origin = await startUnresponsiveHttpServer();
    const healthApi = new HealthApiClient({
      serverConnection: new ServerConnectionClient({
        serverOrigin: origin,
        requestTimeoutMilliseconds: 25,
        contractVersionCheck: new ContractVersionCheckClient(),
      }),
    });

    await expect(healthApi.checkHealth(new AbortController().signal)).resolves.toEqual({
      type: 'unreachable',
    });
  });
});
