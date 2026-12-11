import { json } from 'node:stream/consumers';

import { describe, expect, it, vi } from 'vitest';

import { ServerConnectionClient } from '../../../src/server-connection/api/server-connection.client';
import { TaskApiClient } from '../../../src/task/api/task-api.client';
import { startHttpServer } from '../../_fixtures/http-server';

describe('task editor RPC adapter', () => {
  it('loads, saves, marks a step done, and deletes a task through RPC with the CSRF header', async () => {
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      status: 'ready' as const,
      due: null,
      repeat: null,
      title: 'Pay rent',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Pay rent',
          estimateSeconds: 300,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const doneStep = {
      id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
      title: 'Pay rent',
      estimateSeconds: 300,
      status: 'done' as const,
      timeSpentSeconds: 2100,
    };
    const receive = vi.fn();
    const origin = await startHttpServer(async (request, response) => {
      receive(request.url, request.headers['x-csrf-token'], await json(request));
      const results = {
        '/rpc/tasks/get': task,
        '/rpc/tasks/update': { ...task, title: 'Pay December rent' },
        '/rpc/tasks/markStepDone': { ...task, status: 'done', steps: [doneStep] },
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
    const steps = [{ id: doneStep.id, title: 'Pay rent', estimateSeconds: 300 }];
    const stepDone = {
      id,
      stepId: doneStep.id,
      timeSpentSeconds: 2100,
      deviceTimeZone: 'America/New_York',
    };
    const update = {
      id,
      title: 'Pay December rent',
      steps,
      due: null,
      repeat: null,
      deviceTimeZone: 'America/New_York',
    };
    await expect(taskApi.saveTask(update, signal)).resolves.toEqual({ type: 'saved' });
    await expect(taskApi.markStepDone(stepDone, signal)).resolves.toEqual({
      type: 'markedDone',
      task: { ...task, status: 'done', steps: [doneStep] },
    });
    await expect(taskApi.deleteTask({ id }, signal)).resolves.toEqual({ type: 'deleted' });
    expect(receive.mock.calls).toEqual([
      ['/rpc/tasks/get', 'orpc', { json: { id } }],
      ['/rpc/tasks/update', 'orpc', { json: update }],
      ['/rpc/tasks/markStepDone', 'orpc', { json: stepDone }],
      ['/rpc/tasks/delete', 'orpc', { json: { id } }],
    ]);
  });
});
