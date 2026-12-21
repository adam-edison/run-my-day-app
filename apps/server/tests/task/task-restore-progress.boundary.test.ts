import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { readSessionCookie, sendSignUp } from '../_fixtures/authentication/authentication-app';
import { createDatabaseAppContainer } from '../_fixtures/test-app.container';

describe('restoring task progress with PostgreSQL', () => {
  it('restores a completed task and its step to the progress they had before', async () => {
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
      repeat: null,
      groups: [],
      steps: [{ id: stepId, title: 'Buy stamps', estimateSeconds: 1200, groupId: null }],
      editEventId: null,
    });
    const done = await client.post(`${path}/steps/${stepId}/done`).send({ timeSpentSeconds: 2100 });
    const restored = await client.put(`${path}/progress`).send({
      status: 'started',
      steps: [{ id: stepId, status: 'ready', timeSpentSeconds: null }],
      due: null,
      repeat: null,
      lastCompletedAt: null,
      completionCount: 0,
    });
    const afterRestore = await client.get(path);
    const log = await client.get('/api/activity-log');

    expect([started.status, done.status, restored.status, afterRestore.status]).toEqual([
      200, 200, 200, 200,
    ]);
    expect(done.body.status).toBe('done');
    expect(afterRestore.body).toMatchObject({
      status: 'started',
      steps: [{ id: stepId, status: 'ready', timeSpentSeconds: null }],
    });
    expect(log.body).not.toContainEqual(
      expect.objectContaining({ changes: { status: { old: 'started', new: 'done' } } })
    );
    expect(log.body).not.toContainEqual(
      expect.objectContaining({ itemType: 'step', eventType: 'statusChanged' })
    );
  });
});
