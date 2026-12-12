import { asValue } from 'awilix';
import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { ClockClientFake } from '../_fakes/clock/clock-client.fake';
import { readSessionCookie, sendSignUp } from '../_fixtures/authentication/authentication-app';
import { createAppDatabaseClient } from '../_fixtures/database/test-database';
import { createTestUser } from '../_fixtures/database/test-users';
import { createDatabaseAppContainer } from '../_fixtures/test-app.container';
import { TestTaskRepository } from '../_repositories/test-task.repository';
import { toStepRequests } from '../_fixtures/task/step-requests';

describe('task repeats with PostgreSQL', () => {
  it('saves a weekly repeat, completes the task on Thursday, and reads back next Tuesday', async () => {
    const appContainer = createDatabaseAppContainer();
    const clockClient = new ClockClientFake(new Date('2026-06-04T16:00:00.000Z'));
    appContainer.register({ clockClient: asValue(clockClient) });
    const app = appContainer.cradle.appRouter.createApp();
    const signUp = await sendSignUp({ app, headers: { 'X-Forwarded-For': '203.0.113.68' } });
    const client = request
      .agent(app)
      .set({ 'X-CSRF-Token': 'orpc', Cookie: readSessionCookie(signUp) });
    const settings = await client
      .put('/api/settings/day-and-time')
      .send({ dayStartsAt: '04:00', timeZone: 'America/New_York', firstDayOfWeek: 'monday' });
    const create = await client.post('/api/tasks').send({ title: 'Take out recycling' });
    const path = '/api/tasks/' + create.body.id;
    const steps = toStepRequests(create.body.steps);
    const repeat = {
      type: 'rule',
      rule: { frequency: 'weekly', interval: 1, days: ['tuesday'] },
      basis: 'dueDate',
      ifMissed: 'stayOverdue',
      ends: { type: 'never' },
    };

    const save = await client.patch(path).send({
      title: 'Take out recycling',
      steps,
      due: { date: '2026-06-02', time: null },
      repeat,
    });
    const done = await client
      .post(`${path}/steps/${create.body.steps[0].id}/done`)
      .send({ timeSpentSeconds: null });
    const read = await client.get(path);

    expect([settings.status, save.status, done.status, read.status]).toEqual([200, 200, 200, 200]);
    expect(read.body).toMatchObject({
      status: 'ready',
      due: { date: '2026-06-09', time: null },
      repeat,
      steps: [{ status: 'ready', timeSpentSeconds: null }],
    });
  });

  it('rejects a stored repeat without a due date', async () => {
    const userId = await createTestUser();
    const tasks = new TestTaskRepository({ databaseClient: createAppDatabaseClient() });

    await expect(tasks.createTaskWithRepeatOnly(userId)).rejects.toMatchObject({
      cause: { code: '23514', constraint: 'task_repeat_has_a_due_date' },
    });
  });
});
