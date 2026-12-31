import { describe, expect, it } from 'vitest';

import { openTaskApi } from '../_fixtures/task/task-api';

const userId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';

describe('refused routine run events API', () => {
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
