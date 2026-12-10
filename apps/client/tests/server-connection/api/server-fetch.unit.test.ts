import { describe, expect, it, onTestFinished, vi } from 'vitest';

import { ServerRequestError } from '../../../src/server-connection/server-connection.error';
import { fetchWithDeadline } from '../../../src/server-connection/api/server-fetch.client';

describe('server fetch', () => {
  it('uses the signal reason when fetch wraps a timeout', async () => {
    const deadline = new DOMException('Deadline passed', 'TimeoutError');
    const timeout = vi.spyOn(AbortSignal, 'timeout').mockReturnValue(AbortSignal.abort(deadline));
    const fetch = vi
      .spyOn(globalThis, 'fetch')
      .mockRejectedValue(new Error('Native fetch aborted'));
    onTestFinished(() => {
      fetch.mockRestore();
      timeout.mockRestore();
    });

    await expect(fetchWithDeadline('http://localhost')).rejects.toBe(deadline);
  });

  it('reports a transport failure when fetch rejects before the deadline', async () => {
    const failure = new Error('Native fetch failed');
    const fetch = vi.spyOn(globalThis, 'fetch').mockRejectedValue(failure);
    onTestFinished(() => fetch.mockRestore());

    const response = fetchWithDeadline('http://localhost');
    await expect(response).rejects.toBeInstanceOf(ServerRequestError);
    await expect(response).rejects.toMatchObject({ cause: failure });
  });
});
