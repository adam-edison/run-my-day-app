import { json } from 'node:stream/consumers';

import { describe, expect, it, vi } from 'vitest';

import { ServerConnectionClient } from '../../../src/server-connection/api/server-connection.client';
import { TaskCommentApiClient } from '../../../src/task-comment/api/task-comment-api.client';
import { startHttpServer } from '../../_fixtures/http-server';

describe('task comment RPC adapter', () => {
  it('lists, adds, edits, and deletes comments through RPC with the CSRF header', async () => {
    const comment = {
      id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
      createdAt: '2026-12-10T10:00:00.000Z',
      text: 'Plumber comes Friday',
    };
    const receive = vi.fn();
    const origin = await startHttpServer(async (request, response) => {
      receive(request.url, request.headers['x-csrf-token'], await json(request));
      const results = {
        '/rpc/taskComments/list': [comment],
        '/rpc/taskComments/add': comment,
        '/rpc/taskComments/edit': { ...comment, text: 'Plumber comes Monday' },
        '/rpc/taskComments/delete': {},
      };
      const body = results[request.url as keyof typeof results];
      response.setHeader('Content-Type', 'application/json');
      response.end(JSON.stringify({ json: body }));
    });
    const commentApi = new TaskCommentApiClient({
      serverConnection: new ServerConnectionClient({
        serverOrigin: origin,
        requestTimeoutMilliseconds: 10_000,
      }),
    });
    const { signal } = new AbortController();
    const taskId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
    const { id } = comment;

    await expect(commentApi.listComments({ taskId }, signal)).resolves.toEqual({
      type: 'loaded',
      comments: [comment],
    });
    await expect(
      commentApi.addComment({ taskId, text: 'Plumber comes Friday' }, signal)
    ).resolves.toEqual({ type: 'added', comment });
    await expect(
      commentApi.editComment({ taskId, id, text: 'Plumber comes Monday' }, signal)
    ).resolves.toEqual({ type: 'edited', comment: { ...comment, text: 'Plumber comes Monday' } });
    await expect(commentApi.deleteComment({ taskId, id }, signal)).resolves.toEqual({
      type: 'deleted',
    });
    expect(receive.mock.calls).toEqual([
      ['/rpc/taskComments/list', 'orpc', { json: { taskId } }],
      ['/rpc/taskComments/add', 'orpc', { json: { taskId, text: 'Plumber comes Friday' } }],
      ['/rpc/taskComments/edit', 'orpc', { json: { taskId, id, text: 'Plumber comes Monday' } }],
      ['/rpc/taskComments/delete', 'orpc', { json: { taskId, id } }],
    ]);
  });

  it('turns a missing comment into a not-found rejection', async () => {
    const origin = await startHttpServer((_request, response) => {
      response.statusCode = 404;
      response.setHeader('Content-Type', 'application/json');
      response.end(
        JSON.stringify({
          json: { defined: false, code: 'NOT_FOUND', status: 404, message: 'Not found' },
        })
      );
    });
    const commentApi = new TaskCommentApiClient({
      serverConnection: new ServerConnectionClient({
        serverOrigin: origin,
        requestTimeoutMilliseconds: 10_000,
      }),
    });
    const { signal } = new AbortController();

    await expect(
      commentApi.deleteComment(
        {
          taskId: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        },
        signal
      )
    ).resolves.toEqual({ type: 'rejected', rejection: 'notFound' });
  });
});
