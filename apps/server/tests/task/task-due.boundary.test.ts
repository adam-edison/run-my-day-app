import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { readSessionCookie, sendSignUp } from '../_fixtures/authentication/authentication-app';
import { createAppDatabaseClient } from '../_fixtures/database/test-database';
import { createTestUser } from '../_fixtures/database/test-users';
import { createDatabaseAppContainer } from '../_fixtures/test-app.container';
import { TestTaskRepository } from '../_repositories/test-task.repository';
import { toStepRequests } from '../_fixtures/task/step-requests';

describe('task due dates with PostgreSQL', () => {
  it('saves a due date with a due time and reads both back after clearing the time', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const signUp = await sendSignUp({ app, headers: { 'X-Forwarded-For': '203.0.113.67' } });
    const client = request
      .agent(app)
      .set({ 'X-CSRF-Token': 'orpc', Cookie: readSessionCookie(signUp) });
    const create = await client.post('/api/tasks').send({ title: 'Submit form' });
    const path = '/api/tasks/' + create.body.id;
    const steps = toStepRequests(create.body.steps);

    const withTime = await client.patch(path).send({
      title: 'Submit form',
      steps,
      due: { date: '2026-12-18', time: '17:00', isOptional: false },
      repeat: null,
    });
    const readWithTime = await client.get(path);
    const withoutTime = await client.patch(path).send({
      title: 'Submit form',
      steps,
      due: { date: '2026-12-18', time: null, isOptional: false },
      repeat: null,
    });
    const list = await client.get('/api/tasks');

    expect([withTime.status, readWithTime.status, withoutTime.status, list.status]).toEqual([
      200, 200, 200, 200,
    ]);
    expect(readWithTime.body.due).toEqual({ date: '2026-12-18', time: '17:00', isOptional: false });
    expect(list.body[0].due).toEqual({ date: '2026-12-18', time: null, isOptional: false });
  });

  it('rejects a stored due time without a due date', async () => {
    const userId = await createTestUser();
    const tasks = new TestTaskRepository({ databaseClient: createAppDatabaseClient() });

    await expect(tasks.createTaskWithDueTimeOnly(userId)).rejects.toMatchObject({
      cause: { code: '23514', constraint: 'task_due_time_has_a_due_date' },
    });
  });

  it('saves the time zone of a due time, reads it back, and stores none for a task without one', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const signUp = await sendSignUp({ app, headers: { 'X-Forwarded-For': '203.0.113.68' } });
    const client = request
      .agent(app)
      .set({ 'X-CSRF-Token': 'orpc', Cookie: readSessionCookie(signUp) });
    const create = await client.post('/api/tasks').send({ title: 'Call Tokyo office' });
    const path = '/api/tasks/' + create.body.id;
    const due = { date: '2026-12-23', time: '01:00', isOptional: false };

    const withZone = await client.patch(path).send({ due: { ...due, timeZone: 'Asia/Tokyo' } });
    const readWithZone = await client.get(path);
    const withoutZone = await client.patch(path).send({ due });
    const readWithoutZone = await client.get(path);

    expect([withZone.status, withoutZone.status]).toEqual([200, 200]);
    expect(readWithZone.body.due).toEqual({ ...due, timeZone: 'Asia/Tokyo' });
    expect(readWithoutZone.body.due).toEqual(due);
  });

  it('rejects a stored time zone without a due time', async () => {
    const userId = await createTestUser();
    const tasks = new TestTaskRepository({ databaseClient: createAppDatabaseClient() });

    await expect(tasks.createTaskWithTimeZoneOnly(userId)).rejects.toMatchObject({
      cause: { code: '23514', constraint: 'task_due_time_zone_has_a_due_time' },
    });
  });
});
