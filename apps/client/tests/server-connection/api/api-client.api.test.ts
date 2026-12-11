import { json } from 'node:stream/consumers';

import { describe, expect, it, vi } from 'vitest';

import { ServerConnectionClient } from '../../../src/server-connection/api/server-connection.client';
import { TaskApiClient } from '../../../src/task/api/task-api.client';
import { startHttpServer, startUnresponsiveHttpServer } from '../../_fixtures/http-server';

describe('client RPC adapters', () => {
  it('creates and lists tasks through the RPC endpoint with the CSRF header', async () => {
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      due: null,
      title: 'Pay rent',
      steps: [
        { id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f', title: 'Pay rent', estimateSeconds: 300 },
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
              due: null,
              title: 'Pay rent',
              steps: [
                {
                  id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
                  title: 'Pay rent',
                  estimateSeconds: 300,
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
      }),
    });

    await expect(taskApi.listTasks(new AbortController().signal)).rejects.toMatchObject({
      issues: [expect.objectContaining({ path: [0, 'id'] })],
    });
  });

  it('loads, saves, and deletes a task through RPC with the CSRF header', async () => {
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      due: null,
      title: 'Pay rent',
      steps: [
        { id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f', title: 'Pay rent', estimateSeconds: 300 },
      ],
    };
    const receive = vi.fn();
    const origin = await startHttpServer(async (request, response) => {
      receive(request.url, request.headers['x-csrf-token'], await json(request));
      const results = {
        '/rpc/tasks/get': task,
        '/rpc/tasks/update': { ...task, title: 'Pay December rent' },
        '/rpc/tasks/delete': {},
      };
      const body = results[request.url as keyof typeof results];
      response.setHeader('Content-Type', 'application/json');
      response.end(JSON.stringify({ json: body }));
    });
    const taskApi = new TaskApiClient({
      serverConnection: new ServerConnectionClient({
        serverOrigin: origin,
        requestTimeoutMilliseconds: 10_000,
      }),
    });
    const { signal } = new AbortController();
    const { id } = task;

    await expect(taskApi.getTask({ id }, signal)).resolves.toEqual({ type: 'loaded', task });
    const steps = task.steps;
    const due = { date: '2026-12-18', time: '17:00' };
    await expect(
      taskApi.saveTask({ id, title: 'Pay December rent', steps, due }, signal)
    ).resolves.toEqual({ type: 'saved' });
    await expect(taskApi.deleteTask({ id }, signal)).resolves.toEqual({ type: 'deleted' });
    expect(receive.mock.calls).toEqual([
      ['/rpc/tasks/get', 'orpc', { json: { id } }],
      ['/rpc/tasks/update', 'orpc', { json: { id, title: 'Pay December rent', steps, due } }],
      ['/rpc/tasks/delete', 'orpc', { json: { id } }],
    ]);
  });

  it('reports known editor refusals from the server', async () => {
    const failures = [
      { code: 'NOT_FOUND', status: 404, rejection: 'notFound' },
      { code: 'UNAUTHORIZED', status: 401, rejection: 'unauthorized' },
      { code: 'FORBIDDEN', status: 403, rejection: 'forbidden' },
      { code: 'BAD_REQUEST', status: 400, rejection: 'invalidTitle' },
      { code: 'UNPROCESSABLE_CONTENT', status: 422, rejection: 'invalidTitle' },
    ];
    const replies = failures.values();
    const origin = await startHttpServer((_request, response) => {
      const failure = replies.next().value;
      if (failure === undefined) {
        response.writeHead(500).end();
        return;
      }
      const { code, status } = failure;
      response.writeHead(status, { 'Content-Type': 'application/json' });
      response.end(JSON.stringify({ json: { defined: false, code, status, message: code } }));
    });
    const taskApi = new TaskApiClient({
      serverConnection: new ServerConnectionClient({
        serverOrigin: origin,
        requestTimeoutMilliseconds: 10_000,
      }),
    });
    const { signal } = new AbortController();
    const id = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';

    for (const { rejection } of failures) {
      const steps = [{ title: 'Pay rent', estimateSeconds: 300 }];
      await expect(
        taskApi.saveTask({ id, title: 'Pay rent', steps, due: null }, signal)
      ).resolves.toEqual({
        type: 'rejected',
        rejection,
      });
    }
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
    });

    const response = serverConnection.fetch(serverOrigin);

    await expect(response).rejects.toBeInstanceOf(DOMException);
    await expect(response).rejects.toMatchObject({ name: 'TimeoutError' });
  });
});
