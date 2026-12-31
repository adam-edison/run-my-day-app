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
      list.body.json.map((event: { eventType: string; changes: { outcome: string } }) => [
        event.eventType,
        event.changes.outcome,
      ])
    ).toEqual([
      ['run', 'interrupted'],
      ['runEnded', 'incomplete'],
    ]);
  });

  it('records each pause with its length, and each resume, on the step of the stopped run', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');
    const step = {
      taskId: '4c5d6e7f-8a9b-4c0d-9e1f-2a3b4c5d6e7f',
      stepId: '5d6e7f8a-9b0c-4d1e-8f2a-3b4c5d6e7f8a',
    };
    const runEnd = {
      runId: '9d1e2f3a-4b5c-4d6e-8f7a-0b1c2d3e4f5a',
      routineId: '2a3b4c5d-6e7f-4a8b-9c0d-1e2f3a4b5c6d',
      routineName: 'Morning routine',
      endedAt: '2026-12-10T07:20:00.000Z',
      outcome: 'incomplete',
      stepRuns: [],
    };
    const pauseChanges = [
      { ...step, type: 'paused', occurredAt: '2026-12-10T07:01:00.000Z', lengthSeconds: 600 },
      { ...step, type: 'resumed', occurredAt: '2026-12-10T07:11:00.000Z' },
      { ...step, type: 'paused', occurredAt: '2026-12-10T07:12:00.000Z', lengthSeconds: null },
    ];
    const zeroLength = [
      { ...step, type: 'paused', occurredAt: '2026-12-10T07:01:00.000Z', lengthSeconds: 0 },
    ];

    const refused = await client
      .post('/rpc/activityLog/recordRunEnd')
      .send({ json: { ...runEnd, pauseChanges: zeroLength } });
    const end = await client
      .post('/rpc/activityLog/recordRunEnd')
      .send({ json: { ...runEnd, pauseChanges } });
    const list = await client.post('/rpc/activityLog/list').send({ json: {} });

    expect([refused.status, end.status]).toEqual([400, 200]);
    expect(
      list.body.json.map(
        (event: { eventType: string; itemId: string; changes: { lengthSeconds?: number } }) => [
          event.eventType,
          event.itemId,
          event.changes.lengthSeconds,
        ]
      )
    ).toEqual([
      ['paused', '5d6e7f8a-9b0c-4d1e-8f2a-3b4c5d6e7f8a', 600],
      ['resumed', '5d6e7f8a-9b0c-4d1e-8f2a-3b4c5d6e7f8a', undefined],
      ['paused', '5d6e7f8a-9b0c-4d1e-8f2a-3b4c5d6e7f8a', null],
      ['runEnded', '2a3b4c5d-6e7f-4a8b-9c0d-1e2f3a4b5c6d', undefined],
    ]);
  });

  it('records each extension with the time added on the step of the stopped run, and refuses 0 seconds', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');
    const runEnd = {
      runId: '9d1e2f3a-4b5c-4d6e-8f7a-0b1c2d3e4f5a',
      routineId: '2a3b4c5d-6e7f-4a8b-9c0d-1e2f3a4b5c6d',
      routineName: 'Morning routine',
      endedAt: '2026-12-10T07:20:00.000Z',
      outcome: 'incomplete',
      stepRuns: [],
    };
    const extension = {
      taskId: '4c5d6e7f-8a9b-4c0d-9e1f-2a3b4c5d6e7f',
      stepId: '5d6e7f8a-9b0c-4d1e-8f2a-3b4c5d6e7f8a',
      occurredAt: '2026-12-10T07:01:00.000Z',
    };

    const refused = await client
      .post('/rpc/activityLog/recordRunEnd')
      .send({ json: { ...runEnd, extensions: [{ ...extension, addedSeconds: 0 }] } });
    const end = await client
      .post('/rpc/activityLog/recordRunEnd')
      .send({ json: { ...runEnd, extensions: [{ ...extension, addedSeconds: 300 }] } });
    const list = await client.post('/rpc/activityLog/list').send({ json: {} });

    expect([refused.status, end.status]).toEqual([400, 200]);
    expect(
      list.body.json.map(
        (event: { eventType: string; itemId: string; changes: { addedSeconds?: number } }) => [
          event.eventType,
          event.itemId,
          event.changes.addedSeconds,
        ]
      )
    ).toEqual([
      ['extended', '5d6e7f8a-9b0c-4d1e-8f2a-3b4c5d6e7f8a', 300],
      ['runEnded', '2a3b4c5d-6e7f-4a8b-9c0d-1e2f3a4b5c6d', undefined],
    ]);
  });
});
