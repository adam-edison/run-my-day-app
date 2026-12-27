import { describe, expect, it } from 'vitest';

import { signUpAgent } from '../_fixtures/authentication/authentication-app';
import { createDatabaseAppContainer } from '../_fixtures/test-app.container';

const daily = {
  type: 'dueDates',
  ifMissed: 'oweAll',
  rule: { frequency: 'daily', interval: 1, skipWeekends: false },
  ends: { type: 'never' },
};

describe('date moves of a task with PostgreSQL', () => {
  it('starts a task at 0 postponements, saves the count of a move, and sets it back to 0 on completion', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const client = await signUpAgent(app, '203.0.113.3');
    const created = await client.post('/api/tasks').send({ title: 'Pay rent' });
    const path = `/api/tasks/${created.body.id}`;
    const due = { date: '2099-12-17', time: null, isOptional: false };
    await client.put('/api/settings/day-and-time').send({
      dayStartsAt: '04:00',
      timeZoneMode: 'fixed',
      timeZone: 'UTC',
      firstDayOfWeek: 'monday',
    });

    const moved = await client.patch(path).send({ due, repeat: daily, postponeChange: 1 });
    const afterMove = await client.get(path);
    const completed = await client.post(`${path}/complete`).send({});

    expect(created.body.postponeCount).toBe(0);
    expect(moved.body.task.postponeCount).toBe(1);
    expect(afterMove.body.postponeCount).toBe(1);
    expect(completed.body).toMatchObject({ completionCount: 1, postponeCount: 0 });
  });

  it('moves a task to its next date once, undoes it, and hides the task from another user', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const alice = await signUpAgent(app, '203.0.113.4');
    const bob = await signUpAgent(app, '203.0.113.5');
    const created = await alice.post('/api/tasks').send({ title: 'Vitamins' });
    const path = `/api/tasks/${created.body.id}`;
    const due = { date: '2099-12-16', time: '08:00', isOptional: true };
    await alice.patch(path).send({ due, repeat: daily });
    const logBefore = await alice.get('/api/activity-log');
    const changeId = '3d4e5f6a-7b8c-4d9e-8f0a-1b2c3d4e5f6a';
    const request = { dueDate: '2099-12-17', postponeChange: 1, changeId };

    const refused = await bob.post(`${path}/next-date`).send(request);
    const moved = await alice.post(`${path}/next-date`).send(request);
    const again = await alice.post(`${path}/next-date`).send(request);
    const undone = await alice.post(`${path}/completions/${changeId}/undo`).send({});
    const logAfterUndo = await alice.get('/api/activity-log');

    expect(refused.status).toBe(404);
    expect(moved.body).toMatchObject({
      due: { date: '2099-12-17', time: '08:00', isOptional: true },
      postponeCount: 1,
    });
    expect(again.body).toEqual(moved.body);
    expect(undone.body).toMatchObject({ due, repeat: daily, postponeCount: 0 });
    expect(logAfterUndo.body).toEqual(logBefore.body);
  });
});
