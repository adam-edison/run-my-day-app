import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { readSessionCookie, sendSignUp } from '../_fixtures/authentication/authentication-app';
import { toStepRequests } from '../_fixtures/task/step-requests';
import { createDatabaseAppContainer } from '../_fixtures/test-app.container';

describe('merging task edits in the activity log with PostgreSQL', () => {
  it('removes the edited event when a later save of the visit undoes a steps and a due change', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const signUp = await sendSignUp({ app, headers: { 'X-Forwarded-For': '203.0.113.69' } });
    const client = request
      .agent(app)
      .set({ 'X-CSRF-Token': 'orpc', Cookie: readSessionCookie(signUp) });
    const create = await client.post('/api/tasks').send({ title: 'Submit form' });
    const path = '/api/tasks/' + create.body.id;
    const steps = toStepRequests(create.body.steps);
    const longer = [
      { ...steps[0], estimateSeconds: 600, loopCount: 1, waitForDone: true, groupId: null },
    ];

    const first = await client.patch(path).send({
      title: 'Submit form',
      steps: longer,
      due: { date: '2026-12-18', time: '17:00', isOptional: false },
      repeat: null,
      editEventId: null,
    });
    const second = await client.patch(path).send({
      title: 'Submit form',
      steps,
      due: null,
      repeat: null,
      editEventId: first.body.editEventId,
    });
    const log = await client.get('/api/activity-log');

    expect([first.status, second.status, log.status]).toEqual([200, 200, 200]);
    expect(first.body.editEventId).toEqual(expect.any(String));
    expect(second.body.editEventId).toBeNull();
    expect(log.body.map((event: { eventType: string }) => event.eventType)).toEqual(['added']);
  });

  it('keeps one copy of a new step and one step added event when the same save arrives twice', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const signUp = await sendSignUp({ app, headers: { 'X-Forwarded-For': '203.0.113.70' } });
    const client = request
      .agent(app)
      .set({ 'X-CSRF-Token': 'orpc', Cookie: readSessionCookie(signUp) });
    const create = await client.post('/api/tasks').send({ title: 'Submit form' });
    const path = '/api/tasks/' + create.body.id;
    const steps = toStepRequests(create.body.steps);
    const addedStep = {
      id: '1a3c5e7f-9b2d-4f6a-8c0e-2b4d6f8a0c1e',
      title: 'Attach the receipt',
      estimateSeconds: 300,
      loopCount: 1,
      waitForDone: false,
      groupId: null,
    };
    const save = {
      title: 'Submit form',
      groups: [],
      steps: [...steps, addedStep],
      due: null,
      repeat: null,
      editEventId: '2b4d6f8a-0c1e-4a3c-9e5f-7a9b1c3d5e6f',
    };

    const first = await client.patch(path).send(save);
    const second = await client.patch(path).send(save);
    const task = await client.get(path);
    const log = await client.get('/api/activity-log');

    expect([first.status, second.status, task.status, log.status]).toEqual([200, 200, 200, 200]);
    expect(task.body.steps).toEqual([
      ...create.body.steps,
      {
        ...addedStep,
        runsInBackground: false,
        announcesStart: true,
        startSounds: [{ id: addedStep.id, type: 'announcement' }],
        status: 'ready',
        timeSpentSeconds: null,
        finishedRounds: 0,
        finishedLoops: 0,
      },
    ]);
    expect(log.body).toHaveLength(2);
    expect(log.body[1]).toMatchObject({
      itemType: 'step',
      itemId: addedStep.id,
      eventType: 'added',
      changes: {
        title: { old: null, new: 'Attach the receipt' },
        estimateSeconds: { old: null, new: 300 },
        loopCount: { old: null, new: 1 },
        waitForDone: { old: null, new: false },
        announcesStart: { old: null, new: true },
      },
    });
  });
});
