import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { readSessionCookie, sendSignUp } from '../_fixtures/authentication/authentication-app';
import { createDatabaseAppContainer } from '../_fixtures/test-app.container';

describe('an interrupted step, with PostgreSQL', () => {
  it('keeps its elapsed time after an edit, and loses it when the step is done', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const signUp = await sendSignUp({ app, headers: { 'X-Forwarded-For': '203.0.113.158' } });
    const client = request
      .agent(app)
      .set({ 'X-CSRF-Token': 'orpc', Cookie: readSessionCookie(signUp) });
    const create = await client.post('/api/tasks').send({ title: 'Clean kitchen' });
    const path = '/api/tasks/' + create.body.id;
    const stepId = create.body.steps[0].id;

    const interrupted = await client
      .post(`${path}/steps/${stepId}/interrupted`)
      .send({ elapsedSeconds: 60, completionCount: 0 });
    await client.patch(path).send({ title: 'Clean the kitchen' });
    const afterEdit = await client.get(path);
    await client.post(`${path}/steps/${stepId}/done`).send({ timeSpentSeconds: 300 });
    const afterDone = await client.get(path);

    expect(interrupted.status).toBe(200);
    expect(afterEdit.body).toMatchObject({
      title: 'Clean the kitchen',
      steps: [{ id: stepId, status: 'interrupted', elapsedSeconds: 60 }],
    });
    expect(afterDone.body.steps[0]).toMatchObject({ status: 'done', timeSpentSeconds: 300 });
    expect(afterDone.body.steps[0]).not.toHaveProperty('elapsedSeconds');
  });
});
