import { describe, expect, it, onTestFinished, vi } from 'vitest';

import { ServerRequestError } from '../../../src/server-connection/server-connection.error';
import { ContractVersionCheckClient } from '../../../src/app-update/api/contract-version-check.client';
import { ServerConnectionClient } from '../../../src/server-connection/api/server-connection.client';

describe('server connection fetch', () => {
  it('reports a transport failure when fetch rejects before the deadline', async () => {
    const serverOrigin = 'http://localhost';
    const serverConnection = new ServerConnectionClient({
      serverOrigin,
      requestTimeoutMilliseconds: 10_000,
      contractVersionCheck: new ContractVersionCheckClient(),
    });
    const failure = new Error('Native fetch failed');
    const fetch = vi.spyOn(globalThis, 'fetch').mockRejectedValue(failure);
    onTestFinished(() => fetch.mockRestore());

    const response = serverConnection.fetch(serverOrigin);

    await expect(response).rejects.toBeInstanceOf(ServerRequestError);
    await expect(response).rejects.toMatchObject({ cause: failure });
  });
});
