import { describe, expect, it } from 'vitest';

import { signUpAgent } from '../_fixtures/authentication/authentication-app';
import { createDatabaseAppContainer } from '../_fixtures/test-app.container';

describe('last run of a routine with PostgreSQL', () => {
  it('returns the latest run start of each routine, and never the run of a task or of another user', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const owner = await signUpAgent(app, '203.0.113.126');
    const other = await signUpAgent(app, '203.0.113.127');
    const morning = await owner.post('/api/routines').send({ name: 'Morning routine' });
    const evening = await owner.post('/api/routines').send({ name: 'Evening routine' });
    const laterStart = {
      runId: '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c01',
      routineId: morning.body.id,
      routineName: 'Morning routine',
      startedAt: '2026-12-17T07:00:00.000Z',
    };
    const earlierStart = {
      runId: '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c02',
      routineId: morning.body.id,
      routineName: 'Morning routine',
      startedAt: '2026-12-16T07:00:00.000Z',
    };
    const otherStart = {
      runId: '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c03',
      routineId: evening.body.id,
      routineName: 'Evening routine',
      startedAt: '2026-12-18T07:00:00.000Z',
    };
    const taskStart = {
      runId: '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c04',
      taskId: evening.body.id,
      startedAt: '2026-12-19T07:00:00.000Z',
    };

    const later = await owner
      .post('/rpc/activityLog/recordRunStart')
      .set('X-CSRF-Token', 'orpc')
      .send({ json: laterStart });
    const earlier = await owner
      .post('/rpc/activityLog/recordRunStart')
      .set('X-CSRF-Token', 'orpc')
      .send({ json: earlierStart });
    const others = await other
      .post('/rpc/activityLog/recordRunStart')
      .set('X-CSRF-Token', 'orpc')
      .send({ json: otherStart });
    const ofTask = await owner
      .post('/rpc/activityLog/recordRunStart')
      .set('X-CSRF-Token', 'orpc')
      .send({ json: taskStart });
    const list = await owner.get('/api/routines');

    const statuses = [later, earlier, others, ofTask].map(response => response.status);
    expect(statuses).toEqual([200, 200, 200, 200]);
    expect(list.body).toMatchObject([
      { name: 'Morning routine', lastRunAt: '2026-12-17T07:00:00.000Z' },
      { name: 'Evening routine', lastRunAt: null },
    ]);
  });
});
