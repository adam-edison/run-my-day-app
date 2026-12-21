import { describe, expect, it } from 'vitest';

import { openTaskApi } from '../_fixtures/task/task-api';

const userId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';

describe('stopped routine run events API', () => {
  it('records a stopped run as incomplete, with the interrupted stretch of its last step', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');

    const end = await client.post('/rpc/activityLog/recordRunEnd').send({
      json: {
        runId: '9d1e2f3a-4b5c-4d6e-8f7a-0b1c2d3e4f5a',
        routineId: '2a3b4c5d-6e7f-4a8b-9c0d-1e2f3a4b5c6d',
        routineName: 'Morning routine',
        endedAt: '2026-12-10T07:03:00.000Z',
        outcome: 'incomplete',
        stepRuns: [
          {
            taskId: '4c5d6e7f-8a9b-4c0d-9e1f-2a3b4c5d6e7f',
            stepId: '5d6e7f8a-9b0c-4d1e-8f2a-3b4c5d6e7f8a',
            startedAt: '2026-12-10T07:00:00.000Z',
            estimateSeconds: 300,
            realSeconds: 180,
            outcome: 'interrupted',
          },
        ],
      },
    });
    const list = await client.post('/rpc/activityLog/list').send({ json: {} });

    expect(end.status).toBe(200);
    expect(
      list.body.json.map((event: { eventType: string; changes: { outcome: string } }) => [
        event.eventType,
        event.changes.outcome,
      ])
    ).toEqual([
      ['run', 'interrupted'],
      ['runEnded', 'incomplete'],
    ]);
  });
});
