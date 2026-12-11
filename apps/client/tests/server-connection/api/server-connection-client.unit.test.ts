import { describe, expect, it, onTestFinished, vi } from 'vitest';

import { ServerRequestError } from '../../../src/server-connection/server-connection.error';
import { ServerConnectionClient } from '../../../src/server-connection/api/server-connection.client';

describe('server connection fetch', () => {
  it('uses the signal reason when fetch wraps a timeout', async () => {
    const serverOrigin = 'http://localhost';
    const serverConnection = new ServerConnectionClient({ serverOrigin });
    const deadline = new DOMException('Deadline passed', 'TimeoutError');
    const timeout = vi.spyOn(AbortSignal, 'timeout').mockReturnValue(AbortSignal.abort(deadline));
    const fetch = vi
      .spyOn(globalThis, 'fetch')
      .mockRejectedValue(new Error('Native fetch aborted'));
    onTestFinished(() => {
      fetch.mockRestore();
      timeout.mockRestore();
    });

    await expect(serverConnection.fetch(serverOrigin)).rejects.toBe(deadline);
    expect(timeout).toHaveBeenCalledWith(10_000);
  });

  it('reports a transport failure when fetch rejects before the deadline', async () => {
    const serverOrigin = 'http://localhost';
    const serverConnection = new ServerConnectionClient({ serverOrigin });
    const failure = new Error('Native fetch failed');
    const fetch = vi.spyOn(globalThis, 'fetch').mockRejectedValue(failure);
    onTestFinished(() => fetch.mockRestore());

    const response = serverConnection.fetch(serverOrigin);

    await expect(response).rejects.toBeInstanceOf(ServerRequestError);
    await expect(response).rejects.toMatchObject({ cause: failure });
  });
});
