import { describe, expect, it, onTestFinished, vi } from 'vitest';

import { ServerConnectionClient } from '../../../src/server-connection/api/server-connection.client';
import { HealthApiClient } from '../../../src/health/api/health-api.client';
import { startHttpServer } from '../../_fixtures/http-server';

describe('health API client', () => {
  it('reports the version from the server', async () => {
    const origin = await startHttpServer((_request, response) => {
      response.setHeader('Content-Type', 'application/json');
      response.end(JSON.stringify({ json: { status: 'ok', version: '1.2.3' } }));
    });
    const healthApi = new HealthApiClient({
      serverConnection: new ServerConnectionClient({ serverOrigin: origin }),
    });
    const { signal } = new AbortController();

    await expect(healthApi.checkHealth(signal)).resolves.toEqual({
      kind: 'running',
      version: '1.2.3',
    });
  });

  it('rejects a malformed health response', async () => {
    const origin = await startHttpServer((_request, response) => {
      response.setHeader('Content-Type', 'application/json');
      response.end(JSON.stringify({ json: { status: 'ok', version: 123 } }));
    });
    const healthApi = new HealthApiClient({
      serverConnection: new ServerConnectionClient({ serverOrigin: origin }),
    });

    await expect(healthApi.checkHealth(new AbortController().signal)).rejects.toMatchObject({
      issues: [expect.objectContaining({ path: ['version'] })],
    });
  });

  it('reports the server unreachable after a network error', async () => {
    const origin = await startHttpServer(request => request.socket.destroy());
    const healthApi = new HealthApiClient({
      serverConnection: new ServerConnectionClient({ serverOrigin: origin }),
    });
    const { signal } = new AbortController();

    await expect(healthApi.checkHealth(signal)).resolves.toEqual({ kind: 'unreachable' });
  });

  it('requests a ten-second deadline and reports the server unreachable when it expires', async () => {
    const origin = await startHttpServer(() => {});
    const healthApi = new HealthApiClient({
      serverConnection: new ServerConnectionClient({ serverOrigin: origin }),
    });
    const platformTimeout = AbortSignal.timeout.bind(AbortSignal);
    const timeout = vi.spyOn(AbortSignal, 'timeout').mockImplementation(() => platformTimeout(25));
    onTestFinished(() => timeout.mockRestore());

    await expect(healthApi.checkHealth(new AbortController().signal)).resolves.toEqual({
      kind: 'unreachable',
    });
    expect(timeout).toHaveBeenCalledExactlyOnceWith(10_000);
  });
});
