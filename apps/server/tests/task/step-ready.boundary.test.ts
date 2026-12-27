import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { readSessionCookie, sendSignUp } from '../_fixtures/authentication/authentication-app';
import { createDatabaseAppContainer } from '../_fixtures/test-app.container';

describe('the status of a task before it completed, with PostgreSQL', () => {
  it('is kept with the Done task, and comes back when its done step is set to Ready', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const signUp = await sendSignUp({ app, headers: { 'X-Forwarded-For': '203.0.113.157' } });
    const client = request
      .agent(app)
      .set({ 'X-CSRF-Token': 'orpc', Cookie: readSessionCookie(signUp) });
    const create = await client.post('/api/tasks').send({ title: 'Clean kitchen' });
    const path = '/api/tasks/' + create.body.id;
    const stepId = create.body.steps[0].id;
    await client.patch(path).send({ status: 'started' });
    await client.post(`${path}/complete`).send({});
    const done = await client.get(path);

    const ready = await client.post(`${path}/steps/${stepId}/ready`).send({});
    const afterReady = await client.get(path);

    expect(done.body).toMatchObject({ status: 'done', statusBeforeDone: 'started' });
    expect(ready.status).toBe(200);
    expect(afterReady.body).toMatchObject({
      status: 'started',
      steps: [{ id: stepId, status: 'ready', timeSpentSeconds: null }],
    });
    expect(afterReady.body).not.toHaveProperty('statusBeforeDone');
  });
});
