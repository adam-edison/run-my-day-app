import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { readSessionCookie, sendSignUp } from '../_fixtures/authentication/authentication-app';
import { createDatabaseAppContainer } from '../_fixtures/test-app.container';

describe('task creation with details with PostgreSQL', () => {
  it('stores the status, priority, due date, and repeat sent with a new task', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const signUp = await sendSignUp({ app, headers: { 'X-Forwarded-For': '203.0.113.91' } });
    const client = request
      .agent(app)
      .set({ 'X-CSRF-Token': 'orpc', Cookie: readSessionCookie(signUp) });
    const repeat = {
      type: 'dueDates',
      ifMissed: 'oweAll',
      rule: { frequency: 'weekly', interval: 1, days: ['friday'] },
      ends: { type: 'never' },
    };

    const create = await client.post('/api/tasks').send({
      title: 'Confirm catering',
      status: 'started',
      priority: 'urgent',
      due: { date: '2026-12-18', time: '12:00', isOptional: false },
      repeat,
    });
    const read = await client.get('/api/tasks/' + create.body.id);

    expect([create.status, read.status]).toEqual([200, 200]);
    expect(read.body).toMatchObject({
      status: 'started',
      priority: 'urgent',
      due: { date: '2026-12-18', time: '12:00', isOptional: false },
      repeat,
    });
  });
});
