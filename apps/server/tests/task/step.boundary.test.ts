import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { readSessionCookie, sendSignUp } from '../_fixtures/authentication/authentication-app';
import { createDatabaseAppContainer } from '../_fixtures/test-app.container';

describe('steps with PostgreSQL', () => {
  it('keeps a step marked done through a later save and completes the task with its last step', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const signUp = await sendSignUp({ app, headers: { 'X-Forwarded-For': '203.0.113.69' } });
    const client = request
      .agent(app)
      .set({ 'X-CSRF-Token': 'orpc', Cookie: readSessionCookie(signUp) });
    const create = await client.post('/api/tasks').send({ title: 'Clean kitchen' });
    const path = '/api/tasks/' + create.body.id;
    const dishesId = create.body.steps[0].id;
    const twoSteps = await client.patch(path).send({
      title: 'Clean kitchen',
      due: null,
      repeat: null,
      steps: [
        { id: dishesId, title: 'Dishes', estimateSeconds: 600 },
        { title: 'Floor', estimateSeconds: 600 },
      ],
    });
    const floorId = twoSteps.body.steps[1].id;
    const dishesDone = await client
      .post(`${path}/steps/${dishesId}/done`)
      .send({ timeSpentSeconds: 540 });
    const renamed = await client.patch(path).send({
      title: 'Clean kitchen',
      due: null,
      repeat: null,
      steps: [
        { id: dishesId, title: 'Dishes', estimateSeconds: 600 },
        { id: floorId, title: 'Mop floor', estimateSeconds: 600 },
      ],
    });
    const afterRename = await client.get(path);
    const floorDone = await client
      .post(`${path}/steps/${floorId}/done`)
      .send({ timeSpentSeconds: null });
    const afterFloor = await client.get(path);

    expect([
      twoSteps.status,
      dishesDone.status,
      renamed.status,
      afterRename.status,
      floorDone.status,
      afterFloor.status,
    ]).toEqual([200, 200, 200, 200, 200, 200]);
    expect(afterRename.body).toMatchObject({
      status: 'ready',
      steps: [
        { id: dishesId, title: 'Dishes', status: 'done', timeSpentSeconds: 540 },
        { id: floorId, title: 'Mop floor', status: 'ready', timeSpentSeconds: null },
      ],
    });
    expect(afterFloor.body).toMatchObject({
      status: 'done',
      steps: [
        { id: dishesId, status: 'done', timeSpentSeconds: 540 },
        { id: floorId, status: 'done', timeSpentSeconds: null },
      ],
    });
  });

  it('saves a new task with one step and reads back reordered steps', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const signUp = await sendSignUp({ app, headers: { 'X-Forwarded-For': '203.0.113.66' } });
    const client = request
      .agent(app)
      .set({ 'X-CSRF-Token': 'orpc', Cookie: readSessionCookie(signUp) });
    const create = await client.post('/api/tasks').send({ title: 'Clean kitchen' });
    const path = '/api/tasks/' + create.body.id;
    const [firstStep] = create.body.steps;
    const update = await client.patch(path).send({
      title: 'Clean kitchen',
      due: null,
      repeat: null,
      steps: [
        { title: 'Counters', estimateSeconds: 300 },
        { title: 'Floor', estimateSeconds: 300 },
        { id: firstStep.id, title: 'Clean kitchen', estimateSeconds: 300 },
      ],
    });
    const list = await client.get('/api/tasks');

    expect([create.status, update.status, list.status]).toEqual([200, 200, 200]);
    expect(create.body.steps).toEqual([
      {
        id: expect.any(String),
        title: 'Clean kitchen',
        estimateSeconds: 300,
        status: 'ready',
        timeSpentSeconds: null,
      },
    ]);
    expect(list.body[0].steps).toEqual([
      {
        id: expect.any(String),
        title: 'Counters',
        estimateSeconds: 300,
        status: 'ready',
        timeSpentSeconds: null,
      },
      {
        id: expect.any(String),
        title: 'Floor',
        estimateSeconds: 300,
        status: 'ready',
        timeSpentSeconds: null,
      },
      firstStep,
    ]);
  });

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

  it("refuses a save that uses the step ID of another user and keeps both users' steps", async () => {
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
    const update = await first.patch('/api/tasks/' + dishes.body.id).send({
      title: 'Dishes',
      due: null,
      repeat: null,
      steps: [
        { id: dishes.body.steps[0].id, title: 'Dishes', estimateSeconds: 300 },
        { id: rent.body.steps[0].id, title: 'Pay rent', estimateSeconds: 300 },
      ],
    });
    const firstList = await first.get('/api/tasks');
    const secondList = await second.get('/api/tasks');

    expect([update.status, firstList.status, secondList.status]).toEqual([400, 200, 200]);
    expect(firstList.body).toEqual([dishes.body]);
    expect(secondList.body).toEqual([rent.body]);
  });
});
