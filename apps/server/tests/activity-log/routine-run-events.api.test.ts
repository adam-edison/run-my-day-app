import { describe, expect, it } from 'vitest';

import { openTaskApi } from '../_fixtures/task/task-api';

const userId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';

describe('routine run events API', () => {
  it('records the run start, both step runs, and the complete end in the activity log', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');
    const runStart = {
      runId: '9d1e2f3a-4b5c-4d6e-8f7a-0b1c2d3e4f5a',
      routineId: '2a3b4c5d-6e7f-4a8b-9c0d-1e2f3a4b5c6d',
      routineName: 'Morning routine',
      startedAt: '2026-12-10T07:00:00.000Z',
    };

    const runEnd = {
      runId: '9d1e2f3a-4b5c-4d6e-8f7a-0b1c2d3e4f5a',
      routineId: '2a3b4c5d-6e7f-4a8b-9c0d-1e2f3a4b5c6d',
      routineName: 'Morning routine',
      endedAt: '2026-12-10T07:01:20.000Z',
      outcome: 'complete',
      stepRuns: [
        {
          taskId: '4c5d6e7f-8a9b-4c0d-9e1f-2a3b4c5d6e7f',
          stepId: '5d6e7f8a-9b0c-4d1e-8f2a-3b4c5d6e7f8a',
          startedAt: '2026-12-10T07:00:00.000Z',
          estimateSeconds: 60,
          realSeconds: 20,
          outcome: 'done',
        },
        {
          taskId: '6e7f8a9b-0c1d-4e2f-9a3b-4c5d6e7f8a9b',
          stepId: '7f8a9b0c-1d2e-4f3a-8b4c-5d6e7f8a9b0c',
          startedAt: '2026-12-10T07:00:20.000Z',
          estimateSeconds: 60,
          realSeconds: 60,
          outcome: 'done',
        },
      ],
    };

    const start = await client.post('/rpc/activityLog/recordRunStart').send({ json: runStart });
    const end = await client.post('/rpc/activityLog/recordRunEnd').send({ json: runEnd });
    const list = await client.post('/rpc/activityLog/list').send({ json: {} });

    expect([start.status, end.status, list.status]).toEqual([200, 200, 200]);
    expect(list.body.json).toEqual([
      {
        id: expect.any(String),
        occurredAt: '2026-12-10T07:00:00.000Z',
        itemType: 'routine',
        itemId: '2a3b4c5d-6e7f-4a8b-9c0d-1e2f3a4b5c6d',
        eventType: 'runStarted',
        changes: { runId: '9d1e2f3a-4b5c-4d6e-8f7a-0b1c2d3e4f5a', routineName: 'Morning routine' },
      },
      {
        id: expect.any(String),
        occurredAt: '2026-12-10T07:00:00.000Z',
        itemType: 'step',
        itemId: '5d6e7f8a-9b0c-4d1e-8f2a-3b4c5d6e7f8a',
        eventType: 'run',
        changes: {
          runId: '9d1e2f3a-4b5c-4d6e-8f7a-0b1c2d3e4f5a',
          routineId: '2a3b4c5d-6e7f-4a8b-9c0d-1e2f3a4b5c6d',
          routineName: 'Morning routine',
          taskId: '4c5d6e7f-8a9b-4c0d-9e1f-2a3b4c5d6e7f',
          estimateSeconds: 60,
          realSeconds: 20,
          outcome: 'done',
        },
      },
      {
        id: expect.any(String),
        occurredAt: '2026-12-10T07:00:20.000Z',
        itemType: 'step',
        itemId: '7f8a9b0c-1d2e-4f3a-8b4c-5d6e7f8a9b0c',
        eventType: 'run',
        changes: {
          runId: '9d1e2f3a-4b5c-4d6e-8f7a-0b1c2d3e4f5a',
          routineId: '2a3b4c5d-6e7f-4a8b-9c0d-1e2f3a4b5c6d',
          routineName: 'Morning routine',
          taskId: '6e7f8a9b-0c1d-4e2f-9a3b-4c5d6e7f8a9b',
          estimateSeconds: 60,
          realSeconds: 60,
          outcome: 'done',
        },
      },
      {
        id: expect.any(String),
        occurredAt: '2026-12-10T07:01:20.000Z',
        itemType: 'routine',
        itemId: '2a3b4c5d-6e7f-4a8b-9c0d-1e2f3a4b5c6d',
        eventType: 'runEnded',
        changes: {
          runId: '9d1e2f3a-4b5c-4d6e-8f7a-0b1c2d3e4f5a',
          routineName: 'Morning routine',
          outcome: 'complete',
        },
      },
    ]);
  });

  it('adds nothing more when the same run start and end are sent again', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');
    const runStart = {
      runId: '3e4f5a6b-7c8d-4e9f-8a0b-1c2d3e4f5a6b',
      routineId: '8a9b0c1d-2e3f-4a4b-9c5d-6e7f8a9b0c1d',
      routineName: 'Evening',
      startedAt: '2026-12-10T21:00:00.000Z',
    };
    const runEnd = {
      runId: '3e4f5a6b-7c8d-4e9f-8a0b-1c2d3e4f5a6b',
      routineId: '8a9b0c1d-2e3f-4a4b-9c5d-6e7f8a9b0c1d',
      routineName: 'Evening',
      endedAt: '2026-12-10T21:02:00.000Z',
      outcome: 'complete',
      stepRuns: [
        {
          taskId: '0c1d2e3f-4a5b-4c6d-8e7f-8a9b0c1d2e3f',
          stepId: '1d2e3f4a-5b6c-4d7e-9f8a-9b0c1d2e3f4a',
          startedAt: '2026-12-10T21:00:00.000Z',
          estimateSeconds: 120,
          realSeconds: 120,
          outcome: 'done',
        },
      ],
    };
    await client.post('/rpc/activityLog/recordRunStart').send({ json: runStart });
    await client.post('/rpc/activityLog/recordRunEnd').send({ json: runEnd });

    const start = await client.post('/rpc/activityLog/recordRunStart').send({ json: runStart });
    const end = await client.post('/rpc/activityLog/recordRunEnd').send({ json: runEnd });
    const list = await client.post('/rpc/activityLog/list').send({ json: {} });

    expect([start.status, end.status]).toEqual([200, 200]);
    expect(list.body.json.map((event: { eventType: string }) => event.eventType)).toEqual([
      'runStarted',
      'run',
      'runEnded',
    ]);
  });

  it('refuses a run start whose run ID is not a UUID', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');

    const start = await client.post('/rpc/activityLog/recordRunStart').send({
      json: {
        runId: 'run-1',
        routineId: '2a3b4c5d-6e7f-4a8b-9c0d-1e2f3a4b5c6d',
        routineName: 'Morning routine',
        startedAt: '2026-12-10T07:00:00.000Z',
      },
    });
    const list = await client.post('/rpc/activityLog/list').send({ json: {} });

    expect(start.status).toBe(400);
    expect(list.body.json).toEqual([]);
  });

  it('refuses a run end with a step run of 0 seconds', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');

    const end = await client.post('/rpc/activityLog/recordRunEnd').send({
      json: {
        runId: '9d1e2f3a-4b5c-4d6e-8f7a-0b1c2d3e4f5a',
        routineId: '2a3b4c5d-6e7f-4a8b-9c0d-1e2f3a4b5c6d',
        routineName: 'Morning routine',
        endedAt: '2026-12-10T07:01:00.000Z',
        outcome: 'complete',
        stepRuns: [
          {
            taskId: '4c5d6e7f-8a9b-4c0d-9e1f-2a3b4c5d6e7f',
            stepId: '5d6e7f8a-9b0c-4d1e-8f2a-3b4c5d6e7f8a',
            startedAt: '2026-12-10T07:00:00.000Z',
            estimateSeconds: 60,
            realSeconds: 0,
            outcome: 'done',
          },
        ],
      },
    });
    const list = await client.post('/rpc/activityLog/list').send({ json: {} });

    expect(end.status).toBe(400);
    expect(list.body.json).toEqual([]);
  });
});
