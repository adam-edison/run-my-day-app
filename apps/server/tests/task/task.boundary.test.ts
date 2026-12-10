import request from 'supertest';
import { describe, expect, it } from 'vitest';

import {
  createDatabaseApp,
  readSessionCookie,
  sendSignUp,
} from '../_fixtures/authentication/authentication-app';

describe('tasks with PostgreSQL', () => {
  it('reads back saved tasks oldest first', async () => {
    const app = createDatabaseApp();
    const signUp = await sendSignUp({ app, headers: { 'X-Forwarded-For': '203.0.113.60' } });
    const client = request
      .agent(app)
      .set({ 'X-CSRF-Token': 'orpc', Cookie: readSessionCookie(signUp) });
    const first = await client.post('/api/tasks').send({ title: 'Water plants' });
    const second = await client.post('/api/tasks').send({ title: 'Call the dentist' });
    const list = await client.get('/api/tasks');

    expect([first.status, second.status, list.status]).toEqual([200, 200, 200]);
    expect(list.body).toEqual([
      { ...first.body, title: 'Water plants' },
      { ...second.body, title: 'Call the dentist' },
    ]);
  });

  it('shows each user only their own tasks', async () => {
    const app = createDatabaseApp();
    const firstUser = await sendSignUp({ app, headers: { 'X-Forwarded-For': '203.0.113.61' } });
    const secondUser = await sendSignUp({ app, headers: { 'X-Forwarded-For': '203.0.113.62' } });
    const alice = request
      .agent(app)
      .set({ 'X-CSRF-Token': 'orpc', Cookie: readSessionCookie(firstUser) });
    const bob = request
      .agent(app)
      .set({ 'X-CSRF-Token': 'orpc', Cookie: readSessionCookie(secondUser) });
    const first = await alice.post('/api/tasks').send({ title: 'Buy groceries' });
    const second = await bob.post('/api/tasks').send({ title: 'Prep slides' });
    const aliceList = await alice.get('/api/tasks');
    const bobList = await bob.get('/api/tasks');

    expect([first.status, second.status, aliceList.status, bobList.status]).toEqual([
      200, 200, 200, 200,
    ]);
    expect(aliceList.body).toEqual([{ ...first.body, title: 'Buy groceries' }]);
    expect(bobList.body).toEqual([{ ...second.body, title: 'Prep slides' }]);
  });
});
