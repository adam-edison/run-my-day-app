import { describe, expect, it } from 'vitest';

import { openTaskApi } from '../_fixtures/task/task-api';

const userId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';

describe('skipped steps of a run through the API', () => {
  it('records a skipped step of a complete run as Skipped with a real time of 0 seconds', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');

    const end = await client.post('/rpc/activityLog/recordRunEnd').send({
      json: {
        runId: '9d1e2f3a-4b5c-4d6e-8f7a-0b1c2d3e4f5a',
        routineId: '2a3b4c5d-6e7f-4a8b-9c0d-1e2f3a4b5c6d',
        routineName: 'Morning routine',
        endedAt: '2026-12-10T07:03:00.000Z',
        outcome: 'complete',
        stepRuns: [
          {
            taskId: '4c5d6e7f-8a9b-4c0d-9e1f-2a3b4c5d6e7f',
            stepId: '5d6e7f8a-9b0c-4d1e-8f2a-3b4c5d6e7f8a',
            startedAt: '2026-12-10T07:00:00.000Z',
            estimateSeconds: 300,
            realSeconds: 0,
            outcome: 'skipped',
            pausedSeconds: 0,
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
      },
    });
    const list = await client.post('/rpc/activityLog/list').send({ json: {} });

    expect(end.status).toBe(200);
    expect(
      list.body.json.map(
        (event: { eventType: string; changes: { outcome: string; realSeconds?: number } }) => [
          event.eventType,
          event.changes.outcome,
          event.changes.realSeconds,
        ]
      )
    ).toEqual([
      ['run', 'skipped', 0],
      ['runEnded', 'complete', undefined],
    ]);
  });

  it('refuses a run end with a skipped step that has a real time', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');

    const end = await client.post('/rpc/activityLog/recordRunEnd').send({
      json: {
        runId: '9d1e2f3a-4b5c-4d6e-8f7a-0b1c2d3e4f5a',
        routineId: '2a3b4c5d-6e7f-4a8b-9c0d-1e2f3a4b5c6d',
        routineName: 'Morning routine',
        endedAt: '2026-12-10T07:03:00.000Z',
        outcome: 'complete',
        stepRuns: [
          {
            taskId: '4c5d6e7f-8a9b-4c0d-9e1f-2a3b4c5d6e7f',
            stepId: '5d6e7f8a-9b0c-4d1e-8f2a-3b4c5d6e7f8a',
            startedAt: '2026-12-10T07:00:00.000Z',
            estimateSeconds: 300,
            realSeconds: 20,
            outcome: 'skipped',
            pausedSeconds: 0,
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
      },
    });
    const list = await client.post('/rpc/activityLog/list').send({ json: {} });

    expect(end.status).toBe(400);
    expect(list.body.json).toEqual([]);
  });
});
