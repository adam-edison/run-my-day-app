import { json } from 'node:stream/consumers';

import { describe, expect, it, vi } from 'vitest';

import { ContractVersionCheckClient } from '../../../src/app-update/api/contract-version-check.client';
import { ServerConnectionClient } from '../../../src/server-connection/api/server-connection.client';
import { TaskApiClient } from '../../../src/task/api/task-api.client';
import { startHttpServer } from '../../_fixtures/http-server';

describe('client RPC adapter for undoing a completion', () => {
  it('names the completion to undo, and returns the restored task', async () => {
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      title: 'Pay rent',
      status: 'ready',
      priority: 'none',
      notes: '',
      groups: [],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Pay rent',
          estimateSeconds: 300,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
          status: 'ready',
          timeSpentSeconds: null,
          finishedRounds: 0,
          finishedLoops: 0,
        },
      ],
      due: null,
      repeat: null,
    };
    const receive = vi.fn();
    const origin = await startHttpServer(async (request, response) => {
      receive(request.url, await json(request));
      response.setHeader('Content-Type', 'application/json');
      response.end(JSON.stringify({ json: task }));
    });
    const taskApi = new TaskApiClient({
      serverConnection: new ServerConnectionClient({
        serverOrigin: origin,
        requestTimeoutMilliseconds: 10_000,
        contractVersionCheck: new ContractVersionCheckClient(),
      }),
    });
    const request = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      completionId: '3c4d5e6f-7a8b-4c9d-8e0f-1a2b3c4d5e6f',
      changeId: '4d5e6f7a-8b9c-4d0e-9f1a-2b3c4d5e6f7a',
    };

    const result = await taskApi.undoCompletion(request, new AbortController().signal);

    expect(result).toEqual({ type: 'restored', task });
    expect(receive.mock.calls).toEqual([['/rpc/tasks/undoCompletion', { json: request }]]);
  });

  it('reports an undo that is no longer valid', async () => {
    const origin = await startHttpServer((_request, response) => {
      const error = { defined: false, code: 'CONFLICT', status: 409, message: 'Refused' };
      response.writeHead(409, { 'Content-Type': 'application/json' });
      response.end(JSON.stringify({ json: error }));
    });
    const taskApi = new TaskApiClient({
      serverConnection: new ServerConnectionClient({
        serverOrigin: origin,
        requestTimeoutMilliseconds: 10_000,
        contractVersionCheck: new ContractVersionCheckClient(),
      }),
    });
    const request = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      completionId: '3c4d5e6f-7a8b-4c9d-8e0f-1a2b3c4d5e6f',
    };

    const result = await taskApi.undoCompletion(request, new AbortController().signal);

    expect(result).toEqual({ type: 'rejected', rejection: 'undoOutdated' });
  });
});
