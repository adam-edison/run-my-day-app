import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { readSessionCookie, sendSignUp } from '../_fixtures/authentication/authentication-app';
import { createDatabaseAppContainer } from '../_fixtures/test-app.container';

describe('step saves with PostgreSQL', () => {
  it('stores a step estimate and a time spent of 2147483647 seconds', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const signUp = await sendSignUp({ app, headers: { 'X-Forwarded-For': '203.0.113.90' } });
    const client = request
      .agent(app)
      .set({ 'X-CSRF-Token': 'orpc', Cookie: readSessionCookie(signUp) });
    const create = await client.post('/api/tasks').send({ title: 'Read every book' });
    const path = '/api/tasks/' + create.body.id;
    const stepId = create.body.steps[0].id;
    const update = await client.patch(path).send({
      title: 'Read every book',
      due: null,
      repeat: null,
      steps: [{ id: stepId, title: 'Read every book', estimateSeconds: 2147483647 }],
    });
    const done = await client
      .post(`${path}/steps/${stepId}/done`)
      .send({ timeSpentSeconds: 2147483647 });
    const get = await client.get(path);

    expect([update.status, done.status, get.status]).toEqual([200, 200, 200]);
    expect(get.body.steps).toEqual([
      {
        id: stepId,
        title: 'Read every book',
        estimateSeconds: 2147483647,
        status: 'done',
        timeSpentSeconds: 2147483647,
      },
    ]);
  });

  it("saves a step that has another user's step ID as a new step and keeps the other user's task", async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const firstSignUp = await sendSignUp({ app, headers: { 'X-Forwarded-For': '203.0.113.91' } });
    const secondSignUp = await sendSignUp({ app, headers: { 'X-Forwarded-For': '203.0.113.92' } });
    const first = request
      .agent(app)
      .set({ 'X-CSRF-Token': 'orpc', Cookie: readSessionCookie(firstSignUp) });
    const second = request
      .agent(app)
      .set({ 'X-CSRF-Token': 'orpc', Cookie: readSessionCookie(secondSignUp) });
    const dishes = await first.post('/api/tasks').send({ title: 'Dishes' });
    const rent = await second.post('/api/tasks').send({ title: 'Pay rent' });
    const rentStepId = rent.body.steps[0].id;
    const update = await first.patch('/api/tasks/' + dishes.body.id).send({
      title: 'Dishes',
      due: null,
      repeat: null,
      steps: [
        { id: dishes.body.steps[0].id, title: 'Dishes', estimateSeconds: 300 },
        { id: rentStepId, title: 'Dry', estimateSeconds: 600 },
      ],
    });
    const firstList = await first.get('/api/tasks');
    const secondList = await second.get('/api/tasks');

    expect([update.status, firstList.status, secondList.status]).toEqual([200, 200, 200]);
    expect(firstList.body[0].steps).toEqual([
      dishes.body.steps[0],
      {
        id: expect.not.stringMatching(rentStepId),
        title: 'Dry',
        estimateSeconds: 600,
        status: 'ready',
        timeSpentSeconds: null,
      },
    ]);
    expect(secondList.body).toEqual([rent.body]);
  });

  it('saves a step deleted by an earlier save as a new step when a later save still has it', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const signUp = await sendSignUp({ app, headers: { 'X-Forwarded-For': '203.0.113.93' } });
    const client = request
      .agent(app)
      .set({ 'X-CSRF-Token': 'orpc', Cookie: readSessionCookie(signUp) });
    const create = await client.post('/api/tasks').send({ title: 'Dishes' });
    const path = '/api/tasks/' + create.body.id;
    const dishesId = create.body.steps[0].id;
    const twoSteps = await client.patch(path).send({
      title: 'Dishes',
      due: null,
      repeat: null,
      steps: [
        { id: dishesId, title: 'Dishes', estimateSeconds: 300 },
        { title: 'Counters', estimateSeconds: 300 },
      ],
    });
    const countersId = twoSteps.body.steps[1].id;
    const withoutCounters = await client.patch(path).send({
      title: 'Dishes',
      due: null,
      repeat: null,
      steps: [{ id: dishesId, title: 'Dishes', estimateSeconds: 300 }],
    });
    const staleSave = await client.patch(path).send({
      title: 'Dishes',
      due: null,
      repeat: null,
      steps: [
        { id: dishesId, title: 'Dishes', estimateSeconds: 300 },
        { id: countersId, title: 'Wipe counters', estimateSeconds: 300 },
      ],
    });
    const get = await client.get(path);

    expect([twoSteps.status, withoutCounters.status, staleSave.status, get.status]).toEqual([
      200, 200, 200, 200,
    ]);
    expect(get.body.steps).toEqual([
      create.body.steps[0],
      {
        id: expect.not.stringMatching(countersId),
        title: 'Wipe counters',
        estimateSeconds: 300,
        status: 'ready',
        timeSpentSeconds: null,
      },
    ]);
  });
});
