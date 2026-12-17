import { json } from 'node:stream/consumers';

import { describe, expect, it, vi } from 'vitest';

import { ContractVersionCheckClient } from '../../../src/app-update/api/contract-version-check.client';
import { RoutineApiClient } from '../../../src/routine/api/routine-api.client';
import { ServerConnectionClient } from '../../../src/server-connection/api/server-connection.client';
import { TaskViewApiClient } from '../../../src/task-view/api/task-view-api.client';
import { startHttpServer } from '../../_fixtures/http-server';

describe('task view rename and delete RPC adapter', () => {
  it('renames a task view and deletes another through the RPC endpoints', async () => {
    const renamed = {
      id: '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c',
      createdAt: '2026-12-10T10:00:00.000Z',
      name: 'Books',
      filter: { type: 'group', match: 'all', conditions: [] },
      sorts: [],
    };
    const receive = vi.fn();
    const origin = await startHttpServer(async (request, response) => {
      receive(request.url, request.headers['x-csrf-token'], await json(request));
      response.setHeader('Content-Type', 'application/json');
      const isRename = request.url === '/rpc/taskViews/rename';
      response.end(JSON.stringify({ json: isRename ? renamed : {} }));
    });
    const serverConnection = new ServerConnectionClient({
      serverOrigin: origin,
      requestTimeoutMilliseconds: 10_000,
      contractVersionCheck: new ContractVersionCheckClient(),
    });
    const routineApi = new RoutineApiClient({ serverConnection });
    const taskViewApi = new TaskViewApiClient({ serverConnection, routineApi });
    const { signal } = new AbortController();
    const rename = { id: '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c', name: 'Books' };
    const remove = { id: '1c7b6d2f-3e4a-4f6b-9c8d-0e1f2a3b4c5d' };

    await expect(taskViewApi.renameTaskView(rename, signal)).resolves.toEqual({
      type: 'saved',
      view: renamed,
    });
    await expect(taskViewApi.deleteTaskView(remove, signal)).resolves.toEqual({ type: 'deleted' });
    expect(receive.mock.calls).toEqual([
      ['/rpc/taskViews/rename', 'orpc', { json: rename }],
      ['/rpc/taskViews/delete', 'orpc', { json: remove }],
    ]);
  });

  it('reports a rename answered with NOT_FOUND as missing, and a delete answered with NOT_FOUND as deleted', async () => {
    const origin = await startHttpServer((_request, response) => {
      response.statusCode = 404;
      response.setHeader('Content-Type', 'application/json');
      const error = { defined: false, code: 'NOT_FOUND', status: 404, message: 'Not found' };
      response.end(JSON.stringify({ json: error }));
    });
    const serverConnection = new ServerConnectionClient({
      serverOrigin: origin,
      requestTimeoutMilliseconds: 10_000,
      contractVersionCheck: new ContractVersionCheckClient(),
    });
    const routineApi = new RoutineApiClient({ serverConnection });
    const taskViewApi = new TaskViewApiClient({ serverConnection, routineApi });
    const { signal } = new AbortController();
    const id = '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c';

    await expect(taskViewApi.renameTaskView({ id, name: 'Books' }, signal)).resolves.toEqual({
      type: 'missing',
    });
    await expect(taskViewApi.deleteTaskView({ id }, signal)).resolves.toEqual({ type: 'deleted' });
  });

  it('reports a delete answered with FORBIDDEN as refused', async () => {
    const origin = await startHttpServer((_request, response) => {
      response.statusCode = 403;
      response.setHeader('Content-Type', 'application/json');
      const error = { defined: false, code: 'FORBIDDEN', status: 403, message: 'Forbidden' };
      response.end(JSON.stringify({ json: error }));
    });
    const serverConnection = new ServerConnectionClient({
      serverOrigin: origin,
      requestTimeoutMilliseconds: 10_000,
      contractVersionCheck: new ContractVersionCheckClient(),
    });
    const routineApi = new RoutineApiClient({ serverConnection });
    const taskViewApi = new TaskViewApiClient({ serverConnection, routineApi });
    const id = '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c';

    await expect(taskViewApi.deleteTaskView({ id }, new AbortController().signal)).resolves.toEqual(
      { type: 'refused' }
    );
  });
});
