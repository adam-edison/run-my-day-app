import { asValue } from 'awilix';
import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { ClockClientFake } from '../_fakes/clock/clock-client.fake';
import { readSessionCookie, sendSignUp } from '../_fixtures/authentication/authentication-app';
import { moveOnMissedTasks } from '../_fixtures/task/day-end';
import { toStepRequests } from '../_fixtures/task/step-requests';
import { createDatabaseAppContainer } from '../_fixtures/test-app.container';

describe('move on at the end of the day with PostgreSQL', () => {
  it('keeps a move on task due Monday until 4:00 Tuesday, then moves it to Wednesday', async () => {
    const appContainer = createDatabaseAppContainer();
    const clockClient = new ClockClientFake(new Date('2026-06-01T16:00:00.000Z'));
    appContainer.register({ clockClient: asValue(clockClient) });
    const app = appContainer.cradle.appRouter.createApp();
    const signUp = await sendSignUp({ app, headers: { 'X-Forwarded-For': '203.0.113.69' } });
    const userId = signUp.body.user.id;
    const client = request
      .agent(app)
      .set({ 'X-CSRF-Token': 'orpc', Cookie: readSessionCookie(signUp) });
    await client
      .put('/api/settings/day-and-time')
      .send({ dayStartsAt: '04:00', timeZone: 'America/New_York', firstDayOfWeek: 'monday' });
    const create = await client.post('/api/tasks').send({ title: 'Push-ups' });
    const path = '/api/tasks/' + create.body.id;
    await client.patch(path).send({
      title: 'Push-ups',
      steps: toStepRequests(create.body.steps),
      due: { date: '2026-06-01', time: null },
      repeat: {
        type: 'rule',
        rule: { frequency: 'weekly', interval: 1, days: ['monday', 'wednesday', 'friday'] },
        basis: 'dueDate',
        ifMissed: 'moveOn',
        ends: { type: 'never' },
      },
    });

    clockClient.currentTime = new Date('2026-06-02T07:00:00.000Z');
    await moveOnMissedTasks(appContainer, userId);
    const beforeDayEnd = await client.get(path);
    clockClient.currentTime = new Date('2026-06-02T09:00:00.000Z');
    await moveOnMissedTasks(appContainer, userId);
    const afterDayEnd = await client.get(path);

    expect(beforeDayEnd.body.due).toEqual({ date: '2026-06-01', time: null });
    expect(afterDayEnd.body).toMatchObject({
      status: 'ready',
      due: { date: '2026-06-03', time: null },
    });
  });
});
