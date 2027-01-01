import { describe, expect, it } from 'vitest';

import { signUpAgent } from '../_fixtures/authentication/authentication-app';
import { createDatabaseAppContainer } from '../_fixtures/test-app.container';

describe('step IDs that are not on the task, with PostgreSQL', () => {
  it("saves another task's step ID and another user's step ID as new steps, leaving both unchanged", async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const owner = await signUpAgent(app, '203.0.113.81');
    const other = await signUpAgent(app, '203.0.113.82');
    const kitchen = await owner.post('/api/tasks').send({ title: 'Clean kitchen' });
    const laundry = await owner.post('/api/tasks').send({ title: 'Do laundry' });
    const garden = await other.post('/api/tasks').send({ title: 'Water garden' });
    const kitchenStepId = kitchen.body.steps[0].id;
    const laundryStepId = laundry.body.steps[0].id;
    const gardenStepId = garden.body.steps[0].id;

    const save = await owner.patch('/api/tasks/' + kitchen.body.id).send({
      title: 'Clean kitchen',
      due: null,
      repeat: null,
      groups: [],
      steps: [
        {
          id: kitchenStepId,
          title: 'Dishes',
          estimateSeconds: 600,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
        },
        {
          id: laundryStepId,
          title: 'Counters',
          estimateSeconds: 300,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
        },
        {
          id: gardenStepId,
          title: 'Floor',
          estimateSeconds: 900,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
        },
      ],
      editEventId: null,
    });
    const savedKitchen = await owner.get('/api/tasks/' + kitchen.body.id);
    const savedLaundry = await owner.get('/api/tasks/' + laundry.body.id);
    const savedGarden = await other.get('/api/tasks/' + garden.body.id);
    const savedIds = savedKitchen.body.steps.map((step: { id: string }) => step.id);

    expect([save.status, savedKitchen.status]).toEqual([200, 200]);
    expect(savedKitchen.body.steps).toEqual([
      {
        id: kitchenStepId,
        title: 'Dishes',
        estimateSeconds: 600,
        loopCount: 1,
        waitForDone: false,
        announcesStart: true,
        startSounds: [{ id: kitchenStepId, type: 'announcement' }],
        runsInBackground: false,
        groupId: null,
        status: 'ready',
        timeSpentSeconds: null,
        finishedRounds: 0,
        finishedLoops: 0,
      },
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
        estimateSeconds: 900,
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
    ]);
    expect(savedIds).not.toContain(laundryStepId);
    expect(savedIds).not.toContain(gardenStepId);
    expect(savedLaundry.body).toEqual(laundry.body);
    expect(savedGarden.body).toEqual(garden.body);
  });

  it('saves a step that another device deleted as a new step with its ID and the typed title', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const client = await signUpAgent(app, '203.0.113.83');
    const create = await client.post('/api/tasks').send({ title: 'Clean kitchen' });
    const path = '/api/tasks/' + create.body.id;
    const dishesId = create.body.steps[0].id;
    const floorId = '7f9b1d3e-5a7c-4e9f-b1c2-d3e4f5a6b7c8';
    const dishes = {
      id: dishesId,
      title: 'Dishes',
      estimateSeconds: 600,
      loopCount: 1,
      waitForDone: false,
      groupId: null,
    };
    const unchanged = { title: 'Clean kitchen', due: null, repeat: null, editEventId: null };
    await client.patch(path).send({
      ...unchanged,
      groups: [],
      steps: [
        dishes,
        {
          id: floorId,
          title: 'Floor',
          estimateSeconds: 600,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
        },
      ],
    });
    await client.patch(path).send({ ...unchanged, steps: [dishes] });

    const staleSave = await client.patch(path).send({
      ...unchanged,
      groups: [],
      steps: [
        dishes,
        {
          id: floorId,
          title: 'Mop floor',
          estimateSeconds: 900,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
        },
      ],
    });
    const saved = await client.get(path);

    expect([staleSave.status, saved.status]).toEqual([200, 200]);
    expect(saved.body.steps).toEqual([
      {
        ...dishes,
        announcesStart: true,
        startSounds: [{ id: dishesId, type: 'announcement' }],
        runsInBackground: false,
        status: 'ready',
        timeSpentSeconds: null,
        finishedRounds: 0,
        finishedLoops: 0,
      },
      {
        id: floorId,
        title: 'Mop floor',
        estimateSeconds: 900,
        loopCount: 1,
        waitForDone: false,
        announcesStart: true,
        startSounds: [{ id: floorId, type: 'announcement' }],
        runsInBackground: false,
        groupId: null,
        status: 'ready',
        timeSpentSeconds: null,
        finishedRounds: 0,
        finishedLoops: 0,
      },
    ]);
  });
});
