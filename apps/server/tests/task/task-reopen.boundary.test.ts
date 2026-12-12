import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { readSessionCookie, sendSignUp } from '../_fixtures/authentication/authentication-app';
import { createDatabaseAppContainer } from '../_fixtures/test-app.container';

describe('undoing a completion with PostgreSQL', () => {
  it('reopens the last step of a completed task and gives the task back its earlier status', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const signUp = await sendSignUp({ app, headers: { 'X-Forwarded-For': '203.0.113.69' } });
    const client = request
      .agent(app)
      .set({ 'X-CSRF-Token': 'orpc', Cookie: readSessionCookie(signUp) });
    const create = await client.post('/api/tasks').send({ title: 'Buy stamps' });
    const path = '/api/tasks/' + create.body.id;
    const stepId = create.body.steps[0].id;
    const started = await client.patch(path).send({
      title: 'Buy stamps',
      status: 'started',
      due: null,
      steps: [{ id: stepId, title: 'Buy stamps', estimateSeconds: 1200 }],
      editEventId: null,
    });
    const done = await client.post(`${path}/steps/${stepId}/done`).send({ timeSpentSeconds: 2100 });
    const reopened = await client.post(`${path}/steps/${stepId}/reopen`).send({});
    const afterReopen = await client.get(path);

    expect([started.status, done.status, reopened.status, afterReopen.status]).toEqual([
      200, 200, 200, 200,
    ]);
    expect(done.body.status).toBe('done');
    expect(afterReopen.body).toMatchObject({
      status: 'started',
      steps: [{ id: stepId, status: 'ready', timeSpentSeconds: null }],
    });
  });
});
