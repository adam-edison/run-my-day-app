import { describe, expect, it } from 'vitest';

import { ContractVersionCheckClient } from '../../../src/app-update/api/contract-version-check.client';
import { ServerConnectionClient } from '../../../src/server-connection/api/server-connection.client';
import { TaskApiClient } from '../../../src/task/api/task-api.client';
import { startHttpServer } from '../../_fixtures/http-server';

describe('the client RPC adapter for a step already done', () => {
  it('reports a step already done when the server refuses a mark done with a conflict', async () => {
    const origin = await startHttpServer((_request, response) => {
      response.writeHead(409, { 'Content-Type': 'application/json' });
      response.end(
        JSON.stringify({
          json: {
            defined: false,
            code: 'CONFLICT',
            status: 409,
            message: 'This step is already done.',
          },
        })
      );
    });
    const taskApi = new TaskApiClient({
      serverConnection: new ServerConnectionClient({
        serverOrigin: origin,
        requestTimeoutMilliseconds: 10_000,
        contractVersionCheck: new ContractVersionCheckClient(),
      }),
    });
    const { signal } = new AbortController();
    const request = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      stepId: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
      timeSpentSeconds: 300,
    };

    await expect(taskApi.markStepDone(request, signal)).resolves.toEqual({
      type: 'rejected',
      rejection: 'alreadyDone',
    });
  });
});
