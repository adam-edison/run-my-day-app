import { json } from 'node:stream/consumers';

import { describe, expect, it, vi } from 'vitest';

import { ContractVersionCheckClient } from '../../../src/app-update/api/contract-version-check.client';
import { ServerConnectionClient } from '../../../src/server-connection/api/server-connection.client';
import { TaskApiClient } from '../../../src/task/api/task-api.client';
import { startHttpServer } from '../../_fixtures/http-server';

describe('client RPC adapters for the task editor', () => {
  it('loads, saves, marks a step done, restores progress, completes, and deletes a task through RPC', async () => {
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      repeat: null,
      status: 'ready' as const,
      priority: 'none' as const,
      due: null,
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
        '/rpc/tasks/update': {
          task: { ...task, title: 'Pay December rent' },
          editEventId: '9b1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        },
        '/rpc/tasks/markStepDone': { ...task, status: 'done', steps: [doneStep] },
        '/rpc/tasks/restoreProgress': task,
        '/rpc/tasks/complete': { ...task, status: 'done', steps: [doneStep] },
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
        contractVersionCheck: new ContractVersionCheckClient(),
      }),
    });
    const { signal } = new AbortController();
    const { id } = task;

    await expect(taskApi.getTask({ id }, signal)).resolves.toEqual({ type: 'loaded', task });
    const steps = [{ id: doneStep.id, title: 'Pay rent', estimateSeconds: 300 }];
    const stepDone = { id, stepId: doneStep.id, timeSpentSeconds: 2100 };
    const due = { date: '2026-12-18', time: '17:00', isOptional: false };
    await expect(
      taskApi.saveTask(
        { id, title: 'Pay December rent', steps, due, repeat: null, editEventId: null },
        signal
      )
    ).resolves.toEqual({
      type: 'saved',
      savedTask: {
        task: { ...task, title: 'Pay December rent' },
        editEventId: '9b1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
      },
    });
    await expect(taskApi.markStepDone(stepDone, signal)).resolves.toEqual({
      type: 'markedDone',
      task: { ...task, status: 'done', steps: [doneStep] },
    });
    const progress = { status: 'ready' as const, steps: [], due: null, repeat: null };
    await expect(taskApi.restoreProgress({ id, ...progress }, signal)).resolves.toEqual({
      type: 'restored',
      task,
    });
    await expect(taskApi.completeTask({ id }, signal)).resolves.toEqual({
      type: 'completed',
      task: { ...task, status: 'done', steps: [doneStep] },
    });
    await expect(taskApi.deleteTask({ id }, signal)).resolves.toEqual({ type: 'deleted' });
    expect(receive.mock.calls).toEqual([
      ['/rpc/tasks/get', 'orpc', { json: { id } }],
      [
        '/rpc/tasks/update',
        'orpc',
        {
          json: { id, title: 'Pay December rent', steps, due, repeat: null, editEventId: null },
        },
      ],
      ['/rpc/tasks/markStepDone', 'orpc', { json: stepDone }],
      [
        '/rpc/tasks/restoreProgress',
        'orpc',
        { json: { id, status: 'ready', steps: [], due: null, repeat: null } },
      ],
      ['/rpc/tasks/complete', 'orpc', { json: { id } }],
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
      { code: 'LOCKED', status: 423, rejection: 'taskLocked' },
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
        contractVersionCheck: new ContractVersionCheckClient(),
      }),
    });
    const { signal } = new AbortController();
    const id = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';

    for (const { rejection } of failures) {
      const steps = [{ title: 'Pay rent', estimateSeconds: 300 }];
      await expect(
        taskApi.saveTask(
          { id, title: 'Pay rent', steps, due: null, repeat: null, editEventId: null },
          signal
        )
      ).resolves.toEqual({
        type: 'rejected',
        rejection,
      });
    }
  });

  it('reports a repeated step, a step too long, and a time spent too long from 400 issues', async () => {
    const issueReplies = [
      { path: ['steps'], message: 'Each step can appear once.' },
      { path: ['steps', 0, 'estimateSeconds'], message: 'A step can be at most 24 hours.' },
      {
        path: ['timeSpentSeconds'],
        message: 'A time spent can be at most 2,147,483,647 seconds.',
      },
      {
        path: ['steps', 0, 'timeSpentSeconds'],
        message: 'A time spent can be at most 2,147,483,647 seconds.',
      },
    ].values();
    const origin = await startHttpServer((_request, response) => {
      const issue = issueReplies.next().value;
      const data = { issues: [issue] };
      const error = { defined: false, code: 'BAD_REQUEST', status: 400, message: 'Refused', data };
      response.writeHead(400, { 'Content-Type': 'application/json' });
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
    const steps = [{ id: stepId, title: 'Pay rent', estimateSeconds: 300 }];
    const save = { id, title: 'Pay rent', steps, due: null, repeat: null, editEventId: null };
    const progress = { id, status: 'done' as const, due: null, repeat: null };
    const restoredSteps = [{ id: stepId, status: 'done' as const, timeSpentSeconds: 300 }];

    const results = [
      await taskApi.saveTask(save, signal),
      await taskApi.saveTask(save, signal),
      await taskApi.markStepDone({ id, stepId, timeSpentSeconds: 300 }, signal),
      await taskApi.restoreProgress({ ...progress, steps: restoredSteps }, signal),
    ];

    expect(results).toEqual([
      { type: 'rejected', rejection: 'repeatedStep' },
      { type: 'rejected', rejection: 'stepTooLong' },
      { type: 'rejected', rejection: 'timeSpentTooLong' },
      { type: 'rejected', rejection: 'timeSpentTooLong' },
    ]);
  });
});
