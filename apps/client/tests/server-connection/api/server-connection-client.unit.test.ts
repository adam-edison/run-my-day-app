import { describe, expect, it, onTestFinished, vi } from 'vitest';

import { ServerRequestError } from '../../../src/server-connection/server-connection.error';
import { ContractVersionCheckClient } from '../../../src/app-update/api/contract-version-check.client';
import { ServerConnectionClient } from '../../../src/server-connection/api/server-connection.client';
import { answerAfterDelay } from '../../_fixtures/delayed-fetch';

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

  it('waits past the request deadline for an upload sent as a multipart Request', async () => {
    const serverOrigin = 'http://localhost';
    const serverConnection = new ServerConnectionClient({
      serverOrigin,
      requestTimeoutMilliseconds: 20,
      contractVersionCheck: new ContractVersionCheckClient(),
    });
    const fetch = vi.spyOn(globalThis, 'fetch').mockImplementation(answerAfterDelay);
    onTestFinished(() => fetch.mockRestore());
    const form = new FormData();
    form.append('image', new File(['jpeg'], 'bike-light.jpg', { type: 'image/jpeg' }));
    const upload = new Request(serverOrigin, { method: 'POST', body: form });
    const plain = new Request(serverOrigin, { method: 'POST', body: '{}' });

    const uploadResponse = await serverConnection.fetch(upload);
    const plainResponse = serverConnection.fetch(plain);

    expect(uploadResponse.status).toBe(200);
    await expect(plainResponse).rejects.toThrow();
  });

  it('keeps the stream of changes open past the request deadline', async () => {
    const serverOrigin = 'http://localhost';
    const serverConnection = new ServerConnectionClient({
      serverOrigin,
      requestTimeoutMilliseconds: 20,
      contractVersionCheck: new ContractVersionCheckClient(),
    });
    const fetch = vi.spyOn(globalThis, 'fetch').mockImplementation(answerAfterDelay);
    onTestFinished(() => fetch.mockRestore());
    const url = `${serverOrigin}/rpc/deviceSync/watchChanges`;
    const watch = new Request(url, { method: 'POST', body: '{}' });

    const response = await serverConnection.fetch(watch);

    expect(response.status).toBe(200);
  });
});
