import { describe, expect, it } from 'vitest';

import { openTaskApi } from '../_fixtures/task/task-api';

const userId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';

describe('API for the events of a run by hand', () => {
  it('records the start, the pause, the resume, and the 35 min of Buy stamps once, when the end is sent twice', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');
    const run = {
      runId: '9d1e2f3a-4b5c-4d6e-8f7a-0b1c2d3e4f5a',
      taskId: '4c5d6e7f-8a9b-4c0d-9e1f-2a3b4c5d6e7f',
      stepId: '5d6e7f8a-9b0c-4d1e-8f2a-3b4c5d6e7f8a',
    };
    const step = { taskId: run.taskId, stepId: run.stepId };
    const runStart = { ...run, startedAt: '2026-12-28T19:00:00.000Z' };
    const runEnd = {
      ...run,
      endedAt: '2026-12-28T19:41:00.000Z',
      outcome: 'complete',
      stepRuns: [
        {
          ...step,
          startedAt: '2026-12-28T19:00:00.000Z',
          estimateSeconds: 1200,
          realSeconds: 2100,
          outcome: 'done',
          pausedSeconds: 360,
          addedSeconds: 0,
          place: {
            position: 0,
            entryKey: '0:entry',
            routines: [],
            groups: [],
            loopNumber: 1,
            loopCount: 1,
          },
        },
      ],
      pauseChanges: [
        { ...step, type: 'paused', occurredAt: '2026-12-28T19:10:00.000Z', lengthSeconds: null },
        { ...step, type: 'resumed', occurredAt: '2026-12-28T19:16:00.000Z' },
      ],
    };

    const start = await client.post('/rpc/activityLog/recordRunStart').send({ json: runStart });
    const end = await client.post('/rpc/activityLog/recordRunEnd').send({ json: runEnd });
    const again = await client.post('/rpc/activityLog/recordRunEnd').send({ json: runEnd });
    const list = await client.post('/rpc/activityLog/list').send({ json: {} });

    const item = {
      id: expect.any(String),
      itemType: 'step',
      itemId: '5d6e7f8a-9b0c-4d1e-8f2a-3b4c5d6e7f8a',
    };
    const changes = {
      runId: '9d1e2f3a-4b5c-4d6e-8f7a-0b1c2d3e4f5a',
      taskId: '4c5d6e7f-8a9b-4c0d-9e1f-2a3b4c5d6e7f',
    };
    expect([start.status, end.status, again.status]).toEqual([200, 200, 200]);
    expect(list.body.json).toEqual([
      { ...item, occurredAt: '2026-12-28T19:00:00.000Z', eventType: 'runStarted', changes },
      {
        ...item,
        occurredAt: '2026-12-28T19:10:00.000Z',
        eventType: 'paused',
        changes: { ...changes, lengthSeconds: null },
      },
      { ...item, occurredAt: '2026-12-28T19:16:00.000Z', eventType: 'resumed', changes },
      {
        ...item,
        occurredAt: '2026-12-28T19:00:00.000Z',
        eventType: 'run',
        changes: {
          ...changes,
          estimateSeconds: 1200,
          realSeconds: 2100,
          outcome: 'done',
          pausedSeconds: 360,
          addedSeconds: 0,
          place: {
            position: 0,
            entryKey: '0:entry',
            routines: [],
            groups: [],
            loopNumber: 1,
            loopCount: 1,
          },
        },
      },
    ]);
  });

  it('refuses a run that names both a routine and a task', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');

    const response = await client.post('/rpc/activityLog/recordRunStart').send({
      json: {
        runId: '9d1e2f3a-4b5c-4d6e-8f7a-0b1c2d3e4f5a',
        routineId: '2a3b4c5d-6e7f-4a8b-9c0d-1e2f3a4b5c6d',
        routineName: 'Morning routine',
        taskId: '4c5d6e7f-8a9b-4c0d-9e1f-2a3b4c5d6e7f',
        startedAt: '2026-12-28T19:00:00.000Z',
      },
    });

    expect(response.status).toBe(400);
  });
});
