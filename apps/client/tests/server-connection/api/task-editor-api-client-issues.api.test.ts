import { describe, expect, it } from 'vitest';

import { ContractVersionCheckClient } from '../../../src/app-update/api/contract-version-check.client';
import { ServerConnectionClient } from '../../../src/server-connection/api/server-connection.client';
import { TaskApiClient } from '../../../src/task/api/task-api.client';
import { startHttpServer } from '../../_fixtures/http-server';

describe('client RPC adapters for task editor 400 issues', () => {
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
    const steps = [
      { id: stepId, title: 'Pay rent', estimateSeconds: 300, loopCount: 1, waitForDone: false },
    ];
    const save = {
      id,
      title: 'Pay rent',
      groups: [],
      steps,
      due: null,
      repeat: null,
      editEventId: null,
    };
    const progress = {
      id,
      status: 'done' as const,
      due: null,
      repeat: null,
      lastCompletedAt: null,
      completionCount: 0,
    };
    const restoredSteps = [
      {
        id: stepId,
        status: 'done' as const,
        timeSpentSeconds: 300,
        finishedRounds: 1,
        finishedLoops: 0,
      },
    ];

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
