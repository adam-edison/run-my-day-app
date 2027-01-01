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
    const floorId = '6e8a0c2d-4f6b-4d8e-a0b1-c2d3e4f5a6b7';
    const twoSteps = await client.patch(path).send({
      title: 'Clean kitchen',
      due: null,
      repeat: null,
      groups: [],
      steps: [
        {
          id: dishesId,
          title: 'Dishes',
          estimateSeconds: 600,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
        },
        {
          id: floorId,
          title: 'Floor',
          estimateSeconds: 600,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
        },
      ],
      editEventId: null,
    });
    const dishesDone = await client
      .post(`${path}/steps/${dishesId}/done`)
      .send({ timeSpentSeconds: 540 });
    const renamed = await client.patch(path).send({
      title: 'Clean kitchen',
      due: null,
      repeat: null,
      groups: [],
      steps: [
        {
          id: dishesId,
          title: 'Dishes',
          estimateSeconds: 600,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
        },
        {
          id: floorId,
          title: 'Mop floor',
          estimateSeconds: 600,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
        },
      ],
      editEventId: null,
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
      groups: [],
      steps: [
        {
          title: 'Counters',
          estimateSeconds: 300,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
        },
        { title: 'Floor', estimateSeconds: 300, loopCount: 1, waitForDone: false, groupId: null },
        {
          id: firstStep.id,
          title: 'Clean kitchen',
          estimateSeconds: 300,
          loopCount: 1,
          waitForDone: true,
          groupId: null,
        },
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
        waitForDone: true,
        announcesStart: true,
        startSounds: [{ id: expect.any(String), type: 'announcement' }],
        runsInBackground: false,
        groupId: null,
        status: 'ready',
        timeSpentSeconds: null,
        finishedRounds: 0,
        finishedLoops: 0,
      },
    ]);
    expect(list.body[0].steps).toEqual([
      {
        id: expect.any(String),
        title: 'Counters',
        estimateSeconds: 300,
        loopCount: 1,
        waitForDone: false,
        announcesStart: true,
        startSounds: [{ id: expect.any(String), type: 'announcement' }],
        runsInBackground: false,
        groupId: null,
        status: 'ready',
        timeSpentSeconds: null,
        finishedRounds: 0,
        finishedLoops: 0,
      },
      {
        id: expect.any(String),
        title: 'Floor',
        estimateSeconds: 300,
        loopCount: 1,
        waitForDone: false,
        announcesStart: true,
        startSounds: [{ id: expect.any(String), type: 'announcement' }],
        runsInBackground: false,
        groupId: null,
        status: 'ready',
        timeSpentSeconds: null,
        finishedRounds: 0,
        finishedLoops: 0,
      },
      firstStep,
    ]);
  });
});
