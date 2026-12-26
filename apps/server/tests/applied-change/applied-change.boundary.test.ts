import { describe, expect, it } from 'vitest';

import { signUpAgent } from '../_fixtures/authentication/authentication-app';
import { createDatabaseAppContainer } from '../_fixtures/test-app.container';

describe('repeated outbox entries with PostgreSQL', () => {
  it('completes a task once when the same change is sent twice', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const client = await signUpAgent(app, '203.0.113.220');
    const created = await client.post('/api/tasks').send({ title: 'Pay rent' });
    const path = `/api/tasks/${created.body.id}/complete`;
    const changeId = '0a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d';

    const first = await client.post(path).send({ changeId });
    const logAfterFirst = await client.get('/api/activity-log');
    const repeat = await client.post(path).send({ changeId });
    const logAfterRepeat = await client.get('/api/activity-log');

    expect([first.status, repeat.status]).toEqual([200, 200]);
    expect(repeat.body).toEqual(first.body);
    expect(repeat.body.status).toBe('done');
    expect(logAfterRepeat.body).toEqual(logAfterFirst.body);
  });

  it('refuses a repeated change again when the server refused it the first time', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const client = await signUpAgent(app, '203.0.113.221');
    const created = await client.post('/api/tasks').send({ title: 'Pay rent' });
    const { id, steps } = created.body;
    await client.post(`/api/tasks/${id}/complete`).send({});
    const changeId = '1b2c3d4e-5f6a-4b7c-8d9e-0f1a2b3c4d5e';
    const update = {
      title: 'Pay the rent',
      steps: [{ id: steps[0].id, title: 'Pay rent', estimateSeconds: 300 }],
      due: null,
      repeat: null,
      changeId,
    };

    const first = await client.patch(`/api/tasks/${id}`).send(update);
    const repeat = await client.patch(`/api/tasks/${id}`).send(update);

    expect([first.status, repeat.status]).toEqual([423, 423]);
  });

  it('applies the same change ID once for each user', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const alice = await signUpAgent(app, '203.0.113.222');
    const bob = await signUpAgent(app, '203.0.113.223');
    const aliceTask = await alice.post('/api/tasks').send({ title: 'Buy groceries' });
    const bobTask = await bob.post('/api/tasks').send({ title: 'Prep slides' });
    const changeId = '2c3d4e5f-6a7b-4c8d-9e0f-1a2b3c4d5e6f';

    const aliceComplete = await alice
      .post(`/api/tasks/${aliceTask.body.id}/complete`)
      .send({ changeId });
    const bobComplete = await bob.post(`/api/tasks/${bobTask.body.id}/complete`).send({ changeId });

    expect([aliceComplete.status, bobComplete.status]).toEqual([200, 200]);
    expect([aliceComplete.body.title, bobComplete.body.title]).toEqual([
      'Buy groceries',
      'Prep slides',
    ]);
  });

  it('archives a routine once when the same change is sent twice', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const client = await signUpAgent(app, '203.0.113.224');
    const created = await client.post('/api/routines').send({ name: 'Morning routine' });
    const path = `/api/routines/${created.body.id}/archive`;
    const changeId = '3d4e5f6a-7b8c-4d9e-8f0a-2b3c4d5e6f7a';

    const first = await client.post(path).send({ changeId });
    const logAfterFirst = await client.get('/api/activity-log');
    const repeat = await client.post(path).send({ changeId });
    const logAfterRepeat = await client.get('/api/activity-log');

    expect([first.status, repeat.status]).toEqual([200, 200]);
    expect(repeat.body).toEqual(first.body);
    expect(repeat.body.isArchived).toBe(true);
    expect(logAfterRepeat.body).toEqual(logAfterFirst.body);
  });

  it('undoes a completion of a recurring task by the ID of its change', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const client = await signUpAgent(app, '203.0.113.225');
    await client.put('/api/settings/day-and-time').send({
      dayStartsAt: '04:00',
      timeZoneMode: 'fixed',
      timeZone: 'America/New_York',
      firstDayOfWeek: 'monday',
    });
    const due = { date: '2026-12-18', time: null, isOptional: false };
    const repeat = {
      type: 'dueDates',
      ifMissed: 'oweAll',
      rule: { frequency: 'daily', interval: 1, skipWeekends: false },
      ends: { type: 'never' },
    };
    const created = await client.post('/api/tasks').send({ title: 'Vitamins', due, repeat });
    const path = `/api/tasks/${created.body.id}`;
    const changeId = '4e5f6a7b-8c9d-4e0f-9a1b-3c4d5e6f7a8b';
    const completed = await client.post(`${path}/complete`).send({ changeId });

    const undone = await client.post(`${path}/completions/${changeId}/undo`).send({});

    expect(completed.body.due.date).not.toBe('2026-12-18');
    expect(undone.status).toBe(200);
    expect(undone.body).toEqual(created.body);
  });
});
