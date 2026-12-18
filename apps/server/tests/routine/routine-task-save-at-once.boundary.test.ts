import { describe, expect, it } from 'vitest';

import { signUpAgent } from '../_fixtures/authentication/authentication-app';
import { holdRoutineLock } from '../_fixtures/routine/hold-routine-lock';
import { createDatabaseAppContainer } from '../_fixtures/test-app.container';

describe('a task save and a routine save at once with PostgreSQL', () => {
  it('finishes both when a routine save adds the task while the task save waits for the routines', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const client = await signUpAgent(app, '203.0.113.170');
    const create = await client.post('/api/tasks').send({ title: 'Read' });
    const { id } = create.body;
    const routine = await client.post('/api/routines').send({ name: 'Evening routine' });
    const save = { title: 'Read', due: null, repeat: null, editEventId: null };

    const lock = await holdRoutineLock(routine.body.id);
    const longerRead = client
      .patch('/api/tasks/' + id)
      .send({ ...save, steps: [{ title: 'Read', estimateSeconds: 3600, groupId: null }] })
      .then(response => response);
    await expect.poll(() => lock.countWaiters()).toBe(1);
    await lock.addTaskAndRelease(id);
    const saved = await longerRead;
    const evening = await client.get('/api/routines/' + routine.body.id);

    expect(saved.status).toBe(200);
    expect(evening.body.entries).toEqual([
      { id: expect.any(String), task: expect.objectContaining({ id, title: 'Read' }) },
    ]);
  });
});
