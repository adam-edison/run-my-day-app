import { json } from 'node:stream/consumers';

import { describe, expect, it, vi } from 'vitest';

import { ContractVersionCheckClient } from '../../../src/app-update/api/contract-version-check.client';
import { ServerConnectionClient } from '../../../src/server-connection/api/server-connection.client';
import { TaskApiClient } from '../../../src/task/api/task-api.client';
import { startHttpServer } from '../../_fixtures/http-server';

describe('client RPC adapters for the task editor', () => {
  it('loads, saves, marks a step done, sets it to Ready, restores progress, and completes a task through RPC', async () => {
    const step = {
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
    };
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
      steps: [step],
    };
    const doneStep = { ...step, status: 'done' as const, timeSpentSeconds: 2100 };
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
        '/rpc/tasks/setStepReady': task,
        '/rpc/tasks/restoreProgress': task,
        '/rpc/tasks/complete': { ...task, status: 'done', steps: [doneStep] },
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
    const steps = [
      {
        id: doneStep.id,
        title: 'Pay rent',
        estimateSeconds: 300,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
      },
    ];
    const stepDone = { id, stepId: doneStep.id, timeSpentSeconds: 2100 };
    const due = { date: '2026-12-18', time: '17:00', isOptional: false };
    await expect(
      taskApi.saveTask(
        { id, title: 'Pay December rent', groups: [], steps, due, repeat: null, editEventId: null },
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
    const stepReady = { id, stepId: doneStep.id };
    await expect(taskApi.setStepReady(stepReady, signal)).resolves.toEqual({
      type: 'setReady',
      task,
    });
    const progress = {
      status: 'ready' as const,
      steps: [],
      due: null,
      repeat: null,
      lastCompletedAt: null,
      completionCount: 0,
    };
    await expect(taskApi.restoreProgress({ id, ...progress }, signal)).resolves.toEqual({
      type: 'restored',
      task,
    });
    await expect(taskApi.completeTask({ id, keepsOpenSteps: true }, signal)).resolves.toEqual({
      type: 'completed',
      task: { ...task, status: 'done', steps: [doneStep] },
    });
    expect(receive.mock.calls).toEqual([
      ['/rpc/tasks/get', 'orpc', { json: { id } }],
      [
        '/rpc/tasks/update',
        'orpc',
        {
          json: {
            id,
            title: 'Pay December rent',
            groups: [],
            steps,
            due,
            repeat: null,
            editEventId: null,
          },
        },
      ],
      ['/rpc/tasks/markStepDone', 'orpc', { json: stepDone }],
      ['/rpc/tasks/setStepReady', 'orpc', { json: stepReady }],
      [
        '/rpc/tasks/restoreProgress',
        'orpc',
        {
          json: {
            id,
            status: 'ready',
            steps: [],
            due: null,
            repeat: null,
            lastCompletedAt: null,
            completionCount: 0,
          },
        },
      ],
      ['/rpc/tasks/complete', 'orpc', { json: { id, keepsOpenSteps: true } }],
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
      const steps = [{ title: 'Pay rent', estimateSeconds: 300, loopCount: 1, waitForDone: false }];
      await expect(
        taskApi.saveTask(
          { id, title: 'Pay rent', groups: [], steps, due: null, repeat: null, editEventId: null },
          signal
        )
      ).resolves.toEqual({
        type: 'rejected',
        rejection,
      });
    }
  });
});
