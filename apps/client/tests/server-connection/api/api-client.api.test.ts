import { json } from 'node:stream/consumers';

import { describe, expect, it, vi } from 'vitest';

import { ContractVersionCheckClient } from '../../../src/app-update/api/contract-version-check.client';
import { ServerConnectionClient } from '../../../src/server-connection/api/server-connection.client';
import { TaskApiClient } from '../../../src/task/api/task-api.client';
import { startHttpServer, startUnresponsiveHttpServer } from '../../_fixtures/http-server';

describe('client RPC adapters', () => {
  it('creates and lists tasks through the RPC endpoint with the CSRF header', async () => {
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      repeat: null,
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      due: null,
      title: 'Pay rent',
      groups: [],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Pay rent',
          estimateSeconds: 300,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
          status: 'ready' as const,
          timeSpentSeconds: null,
          finishedRounds: 0,
          finishedLoops: 0,
        },
      ],
    };
    const receive = vi.fn();
    const origin = await startHttpServer(async (request, response) => {
      receive(request.url, request.headers['x-csrf-token'], await json(request));
      response.setHeader('Content-Type', 'application/json');
      response.end(JSON.stringify({ json: request.url?.endsWith('/list') ? [task] : task }));
    });
    const taskApi = new TaskApiClient({
      serverConnection: new ServerConnectionClient({
        serverOrigin: origin,
        requestTimeoutMilliseconds: 10_000,
        contractVersionCheck: new ContractVersionCheckClient(),
      }),
    });
    const { signal } = new AbortController();

    await expect(taskApi.createTask({ title: 'Pay rent' }, signal)).resolves.toEqual({
      type: 'created',
      task,
    });
    await expect(taskApi.listTasks(signal)).resolves.toEqual([task]);
    expect(receive.mock.calls).toEqual([
      ['/rpc/tasks/create', 'orpc', { json: { title: 'Pay rent' } }],
      ['/rpc/tasks/list', 'orpc', { json: {} }],
    ]);
  });

  it('rejects a task list with a malformed task ID', async () => {
    const origin = await startHttpServer((_request, response) => {
      response.setHeader('Content-Type', 'application/json');
      response.end(
        JSON.stringify({
          json: [
            {
              id: 'invalid',
              createdAt: '2026-12-10T10:00:00.000Z',
              lastCompletedAt: null,
              completionCount: 0,
              repeat: null,
              status: 'ready' as const,
              priority: 'none' as const,
              notes: '',
              due: null,
              title: 'Pay rent',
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
            },
          ],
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

    await expect(taskApi.listTasks(new AbortController().signal)).rejects.toMatchObject({
      issues: [expect.objectContaining({ path: [0, 'id'] })],
    });
  });

  it('returns an invalid title rejection when the server refuses the title', async () => {
    const origin = await startHttpServer((_request, response) => {
      response.writeHead(400, { 'Content-Type': 'application/json' });
      response.end(
        JSON.stringify({
          json: { defined: false, code: 'BAD_REQUEST', status: 400, message: 'Bad Request' },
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

    await expect(
      taskApi.createTask({ title: 'Pay rent' }, new AbortController().signal)
    ).resolves.toEqual({ type: 'rejected', rejection: 'invalidTitle' });
  });

  it('cancels a pending task list request when the caller aborts', async () => {
    const received = Promise.withResolvers<void>();
    const origin = await startHttpServer(() => received.resolve());
    const taskApi = new TaskApiClient({
      serverConnection: new ServerConnectionClient({
        serverOrigin: origin,
        requestTimeoutMilliseconds: 10_000,
        contractVersionCheck: new ContractVersionCheckClient(),
      }),
    });
    const controller = new AbortController();

    const request = taskApi.listTasks(controller.signal);
    await received.promise;
    controller.abort();

    await expect(request).rejects.toMatchObject({ name: 'AbortError' });
  });
});

describe('server connection fetch', () => {
  it('rejects with the deadline reason when the server does not answer', async () => {
    const serverOrigin = await startUnresponsiveHttpServer();
    const serverConnection = new ServerConnectionClient({
      serverOrigin,
      requestTimeoutMilliseconds: 25,
      contractVersionCheck: new ContractVersionCheckClient(),
    });

    const response = serverConnection.fetch(serverOrigin);

    await expect(response).rejects.toBeInstanceOf(DOMException);
    await expect(response).rejects.toMatchObject({ name: 'TimeoutError' });
  });
});
