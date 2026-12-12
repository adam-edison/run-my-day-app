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

  it('saves a step looped 3 times and refuses a loop count of 0', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const signUp = await sendSignUp({ app, headers: { 'X-Forwarded-For': '203.0.113.84' } });
    const client = request
      .agent(app)
      .set({ 'X-CSRF-Token': 'orpc', Cookie: readSessionCookie(signUp) });
    const create = await client.post('/api/tasks').send({ title: 'Workout' });
    const path = '/api/tasks/' + create.body.id;
    const stepId = create.body.steps[0].id;
    const looped = await client.patch(path).send({
      title: 'Workout',
      steps: [{ id: stepId, title: '10 push-ups', estimateSeconds: 120, loopCount: 3 }],
    });
    const refused = await client.patch(path).send({
      title: 'Workout',
      steps: [{ id: stepId, title: '10 push-ups', estimateSeconds: 120, loopCount: 0 }],
    });
    const get = await client.get(path);

    expect([create.status, looped.status, refused.status, get.status]).toEqual([
      200, 200, 400, 200,
    ]);
    expect(create.body.steps[0].loopCount).toBe(1);
    expect(get.body.steps).toEqual([
      {
        id: stepId,
        title: '10 push-ups',
        estimateSeconds: 120,
        loopCount: 3,
        status: 'ready',
        timeSpentSeconds: null,
        groupId: null,
      },
    ]);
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
        loopCount: 1,
        status: 'ready',
        timeSpentSeconds: null,
        groupId: null,
      },
    ]);
    expect(list.body[0].steps).toEqual([
      {
        id: expect.any(String),
        title: 'Counters',
        estimateSeconds: 300,
        loopCount: 1,
        status: 'ready',
        timeSpentSeconds: null,
        groupId: null,
      },
      {
        id: expect.any(String),
        title: 'Floor',
        estimateSeconds: 300,
        loopCount: 1,
        status: 'ready',
        timeSpentSeconds: null,
        groupId: null,
      },
      firstStep,
    ]);
  });
});
