import { asValue } from 'awilix';
import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { ClockClientFake } from '../_fakes/clock/clock-client.fake';
import { readSessionCookie, sendSignUp } from '../_fixtures/authentication/authentication-app';
import { toStepRequests } from '../_fixtures/task/step-requests';
import { createDatabaseAppContainer } from '../_fixtures/test-app.container';

describe('undoing a repeat removal with PostgreSQL', () => {
  it('brings back the repeat stored at the removal, with 1 done after a completion that followed the end changes', async () => {
    const appContainer = createDatabaseAppContainer();
    const clockClient = new ClockClientFake(new Date('2026-12-16T15:00:00.000Z'));
    appContainer.register({ clockClient: asValue(clockClient) });
    const app = appContainer.cradle.appRouter.createApp();
    const signUp = await sendSignUp({ app, headers: { 'X-Forwarded-For': '203.0.113.71' } });
    const client = request
      .agent(app)
      .set({ 'X-CSRF-Token': 'orpc', Cookie: readSessionCookie(signUp) });
    await client.put('/api/settings/day-and-time').send({
      dayStartsAt: '04:00',
      timeZoneMode: 'fixed',
      timeZone: 'America/New_York',
      firstDayOfWeek: 'monday',
    });
    const create = await client.post('/api/tasks').send({ title: 'Antibiotics' });
    const path = '/api/tasks/' + create.body.id;
    const edit = { title: 'Antibiotics', steps: toStepRequests(create.body.steps) };
    const due = { date: '2026-12-16', time: null, isOptional: false };
    const rule = { frequency: 'daily', interval: 1, skipWeekends: false };
    const repeat = {
      type: 'dueDates',
      ifMissed: 'oweAll',
      rule,
      ends: { type: 'afterCount', count: 3, completedCount: 0 },
    };
    await client.patch(path).send({ ...edit, due, repeat });
    await client.patch(path).send({ ...edit, due, repeat: { ...repeat, ends: { type: 'never' } } });
    await client.patch(path).send({ ...edit, due, repeat });
    const completion = await client.post(`${path}/complete`).send({});
    const nextDue = completion.body.due;
    const removal = await client.patch(path).send({ ...edit, due: nextDue, repeat: null });

    const undo = await client
      .patch(path)
      .send({ ...edit, due: nextDue, repeat, undoRepeatRemoval: true });
    const read = await client.get(path);

    expect([completion.status, removal.status, undo.status, read.status]).toEqual([
      200, 200, 200, 200,
    ]);
    expect(read.body.repeat).toEqual({ ...repeat, ends: { ...repeat.ends, completedCount: 1 } });
  });
});
