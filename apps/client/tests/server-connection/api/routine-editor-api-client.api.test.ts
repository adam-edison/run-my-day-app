import { json } from 'node:stream/consumers';

import { describe, expect, it, vi } from 'vitest';

import { ContractVersionCheckClient } from '../../../src/app-update/api/contract-version-check.client';
import { RoutineApiClient } from '../../../src/routine/api/routine-api.client';
import { ServerConnectionClient } from '../../../src/server-connection/api/server-connection.client';
import { startHttpServer } from '../../_fixtures/http-server';

describe('client RPC adapters for the routine editor', () => {
  it('loads and saves a routine through RPC', async () => {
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
      title: 'Shower',
      groups: [],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Shower',
          estimateSeconds: 600,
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
    const routine = {
      id: '3a2b1c0d-9e8f-4a7b-8c6d-5e4f3a2b1c0d',
      createdAt: '2026-12-10T11:00:00.000Z',
      name: 'Morning routine',
      isArchived: false,
      lastRunAt: null,
      entries: [{ id: '1b2c3d4e-5f6a-4b7c-8d9e-0f1a2b3c4d5e', task }],
    };
    const receive = vi.fn();
    const origin = await startHttpServer(async (request, response) => {
      receive(request.url, await json(request));
      const results = {
        '/rpc/routines/get': routine,
        '/rpc/routines/update': { ...routine, name: 'Morning' },
      };
      const body = results[request.url as keyof typeof results];
      response.setHeader('Content-Type', 'application/json');
      response.end(JSON.stringify({ json: body }));
    });
    const routineApi = new RoutineApiClient({
      serverConnection: new ServerConnectionClient({
        serverOrigin: origin,
        requestTimeoutMilliseconds: 10_000,
        contractVersionCheck: new ContractVersionCheckClient(),
      }),
    });
    const { signal } = new AbortController();
    const { id } = routine;
    const update = { id, name: 'Morning', entries: [{ taskId: task.id }] };

    await expect(routineApi.getRoutine({ id }, signal)).resolves.toEqual({
      type: 'loaded',
      routine,
    });
    await expect(routineApi.saveRoutine(update, signal)).resolves.toEqual({
      type: 'saved',
      routine: { ...routine, name: 'Morning' },
    });
    expect(receive.mock.calls).toEqual([
      ['/rpc/routines/get', { json: { id } }],
      ['/rpc/routines/update', { json: update }],
    ]);
  });

  it('reports known save refusals and treats a refused load input as a failure', async () => {
    const saveFailures = [
      { code: 'NOT_FOUND', status: 404, rejection: 'notFound' },
      { code: 'UNAUTHORIZED', status: 401, rejection: 'unauthorized' },
      { code: 'FORBIDDEN', status: 403, rejection: 'forbidden' },
      { code: 'BAD_REQUEST', status: 400, rejection: 'invalidName' },
      { code: 'CONFLICT', status: 409, rejection: 'entryMissing' },
      { code: 'UNPROCESSABLE_CONTENT', status: 422, rejection: 'tooLong' },
      { code: 'CONTAINS_ITSELF', status: 422, rejection: 'containsItself' },
      { code: 'TOO_DEEP', status: 422, rejection: 'tooDeep' },
      { code: 'LOCKED', status: 423, rejection: 'routineLocked' },
    ];
    const replies = [...saveFailures, { code: 'BAD_REQUEST', status: 400 }].values();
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
    const routineApi = new RoutineApiClient({
      serverConnection: new ServerConnectionClient({
        serverOrigin: origin,
        requestTimeoutMilliseconds: 10_000,
        contractVersionCheck: new ContractVersionCheckClient(),
      }),
    });
    const { signal } = new AbortController();
    const update = { id: 'not-a-routine-id', name: 'Morning', entries: [] };

    for (const { rejection } of saveFailures) {
      await expect(routineApi.saveRoutine(update, signal)).resolves.toEqual({
        type: 'rejected',
        rejection,
      });
    }
    await expect(routineApi.getRoutine({ id: 'not-a-routine-id' }, signal)).rejects.toThrow();
  });

  it('archives and restores a routine through RPC and reports a routine that is gone', async () => {
    const id = '3a2b1c0d-9e8f-4a7b-8c6d-5e4f3a2b1c0d';
    const routine = {
      id,
      createdAt: '2026-12-10T10:00:00.000Z',
      name: 'Cleaning routine',
      isArchived: true,
      lastRunAt: null,
      entries: [],
    };
    const receive = vi.fn();
    const replies = [
      { status: 200, body: { json: routine } },
      { status: 200, body: { json: { ...routine, isArchived: false } } },
      { status: 404, body: { json: { defined: false, code: 'NOT_FOUND', status: 404 } } },
    ].values();
    const origin = await startHttpServer(async (request, response) => {
      receive(request.url, await json(request));
      const reply = replies.next().value ?? { status: 500, body: {} };
      response.writeHead(reply.status, { 'Content-Type': 'application/json' });
      response.end(JSON.stringify(reply.body));
    });
    const routineApi = new RoutineApiClient({
      serverConnection: new ServerConnectionClient({
        serverOrigin: origin,
        requestTimeoutMilliseconds: 10_000,
        contractVersionCheck: new ContractVersionCheckClient(),
      }),
    });
    const { signal } = new AbortController();

    await expect(routineApi.archiveRoutine({ id }, signal)).resolves.toEqual({
      type: 'saved',
      routine,
    });
    await expect(routineApi.restoreRoutine({ id }, signal)).resolves.toEqual({
      type: 'saved',
      routine: { ...routine, isArchived: false },
    });
    await expect(routineApi.archiveRoutine({ id }, signal)).resolves.toEqual({
      type: 'rejected',
      rejection: 'notFound',
    });
    expect(receive.mock.calls).toEqual([
      ['/rpc/routines/archive', { json: { id } }],
      ['/rpc/routines/restore', { json: { id } }],
      ['/rpc/routines/archive', { json: { id } }],
    ]);
  });
});
