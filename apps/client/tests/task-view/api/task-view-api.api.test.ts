import { json } from 'node:stream/consumers';

import { describe, expect, it, vi } from 'vitest';

import { ContractVersionCheckClient } from '../../../src/app-update/api/contract-version-check.client';
import { RoutineApiClient } from '../../../src/routine/api/routine-api.client';
import { ServerConnectionClient } from '../../../src/server-connection/api/server-connection.client';
import { TaskViewApiClient } from '../../../src/task-view/api/task-view-api.client';
import { startHttpServer } from '../../_fixtures/http-server';

describe('task view RPC adapter', () => {
  it('lists task views, and the task IDs of the task entries in each routine, with the CSRF header', async () => {
    const taskView = {
      id: '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c',
      createdAt: '2026-12-10T10:00:00.000Z',
      name: 'Replies',
      filter: { type: 'group', match: 'all', conditions: [] },
      sorts: [],
    };
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      repeat: null,
      status: 'ready',
      priority: 'none',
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
    };
    const morning = {
      id: '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d',
      createdAt: '2026-12-10T10:00:00.000Z',
      name: 'Morning',
      isArchived: false,
      lastRunAt: null,
      entries: [{ id: '2b3c4d5e-6f7a-4b8c-9d0e-1f2a3b4c5d6e', task }],
    };
    const routines = [
      morning,
      {
        id: '3c4d5e6f-7a8b-4c9d-8e1f-2a3b4c5d6e7f',
        createdAt: '2026-12-10T10:00:00.000Z',
        name: 'Evening',
        isArchived: false,
        lastRunAt: null,
        entries: [
          {
            id: '4d5e6f7a-8b9c-4d0e-9f2a-3b4c5d6e7f8a',
            task: { ...task, id: '6e7f8a9b-0c1d-4e2f-8a3b-4c5d6e7f8a9b', title: 'Read' },
          },
          { id: '8a9b0c1d-2e3f-4a5b-8c6d-7e8f9a0b1c2d', routine: morning },
        ],
      },
    ];
    const receive = vi.fn();
    const origin = await startHttpServer(async (request, response) => {
      receive(request.url, request.headers['x-csrf-token'], await json(request));
      response.setHeader('Content-Type', 'application/json');
      const isTaskViewList = request.url === '/rpc/taskViews/list';
      response.end(JSON.stringify({ json: isTaskViewList ? [taskView] : routines }));
    });
    const serverConnection = new ServerConnectionClient({
      serverOrigin: origin,
      requestTimeoutMilliseconds: 10_000,
      contractVersionCheck: new ContractVersionCheckClient(),
    });
    const routineApi = new RoutineApiClient({ serverConnection });
    const taskViewApi = new TaskViewApiClient({ serverConnection, routineApi });
    const { signal } = new AbortController();

    await expect(taskViewApi.listTaskViews(signal)).resolves.toEqual([taskView]);
    await expect(taskViewApi.listRoutineTaskIds(signal)).resolves.toEqual([
      '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      '6e7f8a9b-0c1d-4e2f-8a3b-4c5d6e7f8a9b',
    ]);
    expect(receive.mock.calls).toEqual([
      ['/rpc/taskViews/list', 'orpc', { json: {} }],
      ['/rpc/routines/list', 'orpc', { json: {} }],
    ]);
  });

  it('creates a task view and saves its filter and sort through the RPC endpoint', async () => {
    const filter = { type: 'group', match: 'all', conditions: [] };
    const created = {
      id: '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c',
      createdAt: '2026-12-10T10:00:00.000Z',
      name: 'Replies',
      filter,
      sorts: [],
    };
    const saved = { ...created, sorts: [{ property: 'due', direction: 'ascending' }] };
    const receive = vi.fn();
    const origin = await startHttpServer(async (request, response) => {
      receive(request.url, request.headers['x-csrf-token'], await json(request));
      response.setHeader('Content-Type', 'application/json');
      const isCreate = request.url === '/rpc/taskViews/create';
      response.end(JSON.stringify({ json: isCreate ? created : saved }));
    });
    const serverConnection = new ServerConnectionClient({
      serverOrigin: origin,
      requestTimeoutMilliseconds: 10_000,
      contractVersionCheck: new ContractVersionCheckClient(),
    });
    const routineApi = new RoutineApiClient({ serverConnection });
    const taskViewApi = new TaskViewApiClient({ serverConnection, routineApi });
    const { signal } = new AbortController();
    const request = {
      id: '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c',
      filter: { type: 'group' as const, match: 'all' as const, conditions: [] },
      sorts: [{ property: 'due' as const, direction: 'ascending' as const }],
    };

    await expect(taskViewApi.createTaskView({ name: 'Replies' }, signal)).resolves.toEqual(created);
    await expect(taskViewApi.updateTaskView(request, signal)).resolves.toEqual({
      type: 'saved',
      view: saved,
    });
    expect(receive.mock.calls).toEqual([
      ['/rpc/taskViews/create', 'orpc', { json: { name: 'Replies' } }],
      ['/rpc/taskViews/update', 'orpc', { json: request }],
    ]);
  });

  it('reports a save the server answers with NOT_FOUND as a missing view', async () => {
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
    const request = {
      id: '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c',
      filter: { type: 'group' as const, match: 'all' as const, conditions: [] },
      sorts: [],
    };

    await expect(
      taskViewApi.updateTaskView(request, new AbortController().signal)
    ).resolves.toEqual({ type: 'missing' });
  });
});
