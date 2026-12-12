import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { readSessionCookie, sendSignUp } from '../_fixtures/authentication/authentication-app';
import { createDatabaseAppContainer } from '../_fixtures/test-app.container';

describe('merging task edits in the activity log with PostgreSQL', () => {
  it('removes the edited event when a later save of the visit undoes a steps and a due change', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const signUp = await sendSignUp({ app, headers: { 'X-Forwarded-For': '203.0.113.69' } });
    const client = request
      .agent(app)
      .set({ 'X-CSRF-Token': 'orpc', Cookie: readSessionCookie(signUp) });
    const create = await client.post('/api/tasks').send({ title: 'Submit form' });
    const path = '/api/tasks/' + create.body.id;
    const { steps } = create.body;
    const longer = [{ ...steps[0], estimateSeconds: 600 }];

    const first = await client.patch(path).send({
      title: 'Submit form',
      steps: longer,
      due: { date: '2026-12-18', time: '17:00' },
      editEventId: null,
    });
    const second = await client
      .patch(path)
      .send({ title: 'Submit form', steps, due: null, editEventId: first.body.editEventId });
    const log = await client.get('/api/activity-log');

    expect([first.status, second.status, log.status]).toEqual([200, 200, 200]);
    expect(first.body.editEventId).toEqual(expect.any(String));
    expect(second.body.editEventId).toBeNull();
    expect(log.body.map((event: { eventType: string }) => event.eventType)).toEqual(['added']);
  });
});
