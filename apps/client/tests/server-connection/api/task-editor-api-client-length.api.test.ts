import { describe, expect, it } from 'vitest';

import { ContractVersionCheckClient } from '../../../src/app-update/api/contract-version-check.client';
import { ServerConnectionClient } from '../../../src/server-connection/api/server-connection.client';
import { TaskApiClient } from '../../../src/task/api/task-api.client';
import { startHttpServer } from '../../_fixtures/http-server';

describe('client RPC adapter for task length refusals', () => {
  it('reports a task too long', async () => {
    const origin = await startHttpServer((_request, response) => {
      const message = 'A task can be at most 24 hours.';
      const error = { defined: false, status: 422, code: 'TASK_TOO_LONG', message };
      response.writeHead(422, { 'Content-Type': 'application/json' });
      response.end(JSON.stringify({ json: error }));
    });
    const taskApi = new TaskApiClient({
      serverConnection: new ServerConnectionClient({
        serverOrigin: origin,
        requestTimeoutMilliseconds: 10_000,
        contractVersionCheck: new ContractVersionCheckClient(),
      }),
    });
    const { signal } = new AbortController();
    const id = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
    const stepId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const steps = [{ id: stepId, title: 'Drive', estimateSeconds: 72_000, loopCount: 1 }];
    const save = {
      id,
      title: 'Road trip',
      groups: [],
      steps,
      due: null,
      repeat: null,
      editEventId: null,
    };

    await expect(taskApi.saveTask(save, signal)).resolves.toEqual({
      type: 'rejected',
      rejection: 'taskTooLong',
    });
  });
});
