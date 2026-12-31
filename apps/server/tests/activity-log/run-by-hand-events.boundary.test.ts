import { describe, expect, it } from 'vitest';

import { signUpAgent } from '../_fixtures/authentication/authentication-app';
import { createDatabaseAppContainer } from '../_fixtures/test-app.container';

describe('the run of a task by hand with PostgreSQL', () => {
  it('stores its start, its step, and its end for the user who sent it, and nothing for another user', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const sender = await signUpAgent(app, '203.0.113.171');
    const other = await signUpAgent(app, '203.0.113.172');
    const run = {
      runId: '2b3c4d5e-6f7a-4b8c-9d0e-1f2a3b4c5d06',
      taskId: '4c5d6e7f-8a9b-4c0d-9e1f-2a3b4c5d6e7f',
    };
    const runStart = { ...run, startedAt: '2026-12-28T19:00:00.000Z' };
    const runEnd = {
      ...run,
      endedAt: '2026-12-28T19:05:00.000Z',
      outcome: 'complete',
      stepRuns: [
        {
          taskId: '4c5d6e7f-8a9b-4c0d-9e1f-2a3b4c5d6e7f',
          stepId: '5d6e7f8a-9b0c-4d1e-8f2a-3b4c5d6e7f8a',
          startedAt: '2026-12-28T19:00:00.000Z',
          estimateSeconds: 300,
          realSeconds: 300,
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
    };

    const start = await sender
      .post('/rpc/activityLog/recordRunStart')
      .set('X-CSRF-Token', 'orpc')
      .send({ json: runStart });
    const end = await sender
      .post('/rpc/activityLog/recordRunEnd')
      .set('X-CSRF-Token', 'orpc')
      .send({ json: runEnd });
    const list = await sender.get('/api/activity-log');
    const otherList = await other.get('/api/activity-log');

    expect([start.status, end.status]).toEqual([200, 200]);
    expect(list.body).toMatchObject([
      { itemType: 'task', eventType: 'runStarted', changes: { runId: run.runId } },
      { itemType: 'step', eventType: 'run', changes: { realSeconds: 300 } },
      { itemType: 'task', eventType: 'runEnded', changes: { outcome: 'complete' } },
    ]);
    expect(otherList.body).toEqual([]);
  });
});
