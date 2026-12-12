import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { readSessionCookie, sendSignUp } from '../_fixtures/authentication/authentication-app';
import { createDatabaseAppContainer } from '../_fixtures/test-app.container';

describe('task notes with PostgreSQL', () => {
  it('saves notes and reads them back', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const signUp = await sendSignUp({ app, headers: { 'X-Forwarded-For': '203.0.113.70' } });
    const client = request
      .agent(app)
      .set({ 'X-CSRF-Token': 'orpc', Cookie: readSessionCookie(signUp) });
    const create = await client.post('/api/tasks').send({ title: 'Fix sink' });
    const path = '/api/tasks/' + create.body.id;
    const steps = [{ id: create.body.steps[0].id, title: 'Fix sink', estimateSeconds: 300 }];
    const notes = '## Parts\n\n<details>\n<summary>Tried</summary>\n\nTape\n</details>';
    const update = await client
      .patch(path)
      .send({ title: 'Fix sink', notes, steps, due: null, repeat: null });
    const get = await client.get(path);

    expect([create.status, update.status, get.status]).toEqual([200, 200, 200]);
    expect(create.body.notes).toBe('');
    expect(get.body).toEqual({ ...create.body, notes });
  });
});
