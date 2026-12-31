import { describe, expect, it } from 'vitest';

import { openTaskApi } from '../_fixtures/task/task-api';

const userId = '7e1f2a3b-4c5d-4e6f-8a7b-9c0d1e2f3a4b';
const blockId = '1f2e3d4c-5b6a-4978-8a9b-0c1d2e3f4a5b';

describe('block run events API', () => {
  it('records the start, the step of a task view, the end, and the restart of a block', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');
    const run = { runId: '9d1e2f3a-4b5c-4d6e-8f7a-0b1c2d3e4f5a', blockId, blockName: 'Morning' };
    const runStart = { ...run, startedAt: '2026-12-10T07:00:00.000Z', isRestart: false };
    const runEnd = {
      ...run,
      endedAt: '2026-12-10T07:20:00.000Z',
      stepRuns: [
        {
          taskId: '4c5d6e7f-8a9b-4c0d-9e1f-2a3b4c5d6e7f',
          stepId: '5d6e7f8a-9b0c-4d1e-8f2a-3b4c5d6e7f8a',
          startedAt: '2026-12-10T07:00:00.000Z',
          estimateSeconds: 60,
          realSeconds: 15,
          outcome: 'interrupted',
          pausedSeconds: 0,
          addedSeconds: 0,
          place: {
            position: 0,
            entryKey: '1:4c5d6e7f-8a9b-4c0d-9e1f-2a3b4c5d6e7f',
            routines: [],
            groups: [],
            loopNumber: 1,
            loopCount: 1,
          },
        },
      ],
    };
    const restart = {
      ...run,
      runId: '0b1c2d3e-4f5a-4b6c-8d7e-9f0a1b2c3d4e',
      startedAt: '2026-12-10T07:25:00.000Z',
      isRestart: true,
    };

    const start = await client.post('/rpc/activityLog/recordRunStart').send({ json: runStart });
    const end = await client.post('/rpc/activityLog/recordRunEnd').send({ json: runEnd });
    const again = await client.post('/rpc/activityLog/recordRunStart').send({ json: restart });
    const list = await client.post('/rpc/activityLog/list').send({ json: {} });

    expect([start.status, end.status, again.status]).toEqual([200, 200, 200]);
    expect(list.body.json).toEqual([
      {
        id: expect.any(String),
        occurredAt: '2026-12-10T07:00:00.000Z',
        itemType: 'block',
        itemId: blockId,
        eventType: 'runStarted',
        changes: { runId: '9d1e2f3a-4b5c-4d6e-8f7a-0b1c2d3e4f5a', blockName: 'Morning' },
      },
      {
        id: expect.any(String),
        occurredAt: '2026-12-10T07:00:00.000Z',
        itemType: 'step',
        itemId: '5d6e7f8a-9b0c-4d1e-8f2a-3b4c5d6e7f8a',
        eventType: 'run',
        changes: {
          runId: '9d1e2f3a-4b5c-4d6e-8f7a-0b1c2d3e4f5a',
          blockId,
          blockName: 'Morning',
          taskId: '4c5d6e7f-8a9b-4c0d-9e1f-2a3b4c5d6e7f',
          estimateSeconds: 60,
          realSeconds: 15,
          outcome: 'interrupted',
          pausedSeconds: 0,
          addedSeconds: 0,
          place: {
            position: 0,
            entryKey: '1:4c5d6e7f-8a9b-4c0d-9e1f-2a3b4c5d6e7f',
            routines: [],
            groups: [],
            loopNumber: 1,
            loopCount: 1,
          },
        },
      },
      {
        id: expect.any(String),
        occurredAt: '2026-12-10T07:20:00.000Z',
        itemType: 'block',
        itemId: blockId,
        eventType: 'runEnded',
        changes: { runId: '9d1e2f3a-4b5c-4d6e-8f7a-0b1c2d3e4f5a', blockName: 'Morning' },
      },
      {
        id: expect.any(String),
        occurredAt: '2026-12-10T07:25:00.000Z',
        itemType: 'block',
        itemId: blockId,
        eventType: 'runRestarted',
        changes: { runId: '0b1c2d3e-4f5a-4b6c-8d7e-9f0a1b2c3d4e', blockName: 'Morning' },
      },
    ]);
  });

  it('refuses the end of a run that names both a block and a routine of its own', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');

    const end = await client.post('/rpc/activityLog/recordRunEnd').send({
      json: {
        runId: '3e4f5a6b-7c8d-4e9f-8a0b-1c2d3e4f5a6b',
        blockId,
        blockName: 'Morning',
        routineId: '2a3b4c5d-6e7f-4a8b-9c0d-1e2f3a4b5c6d',
        routineName: 'Get up',
        endedAt: '2026-12-10T07:20:00.000Z',
        outcome: 'complete',
        stepRuns: [],
      },
    });

    expect(end.status).toBe(400);
  });
});
