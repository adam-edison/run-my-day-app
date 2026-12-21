import { describe, expect, it } from 'vitest';

import { ClockClientFake } from '../_fakes/clock/clock-client.fake';
import { openTaskApi, openTaskApiWithClock } from '../_fixtures/task/task-api';

describe('restoring task progress through the API', () => {
  it('restores a step marked done, and its task, to the progress they had before', async () => {
    const clock = new ClockClientFake(new Date('2026-12-12T15:00:00.000Z'));
    const client = openTaskApiWithClock('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11', clock).set(
      'X-CSRF-Token',
      'orpc'
    );
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Buy stamps' } });
    const { id } = create.body.json;
    const stepId = create.body.json.steps[0].id;
    await client
      .post('/rpc/tasks/markStepDone')
      .send({ json: { id, stepId, timeSpentSeconds: 2100 } });

    const restored = await client.post('/rpc/tasks/restoreProgress').send({
      json: {
        id,
        status: 'ready',
        steps: [{ id: stepId, status: 'ready', timeSpentSeconds: null }],
        due: null,
        repeat: null,
        lastCompletedAt: null,
        completionCount: 0,
      },
    });

    expect(restored.status).toBe(200);
    expect(restored.body.json).toMatchObject({
      status: 'ready',
      steps: [{ id: stepId, status: 'ready', timeSpentSeconds: null }],
    });
  });

  it('removes the done events when the restore undoes them, and records them again when the step is marked done again', async () => {
    const clock = new ClockClientFake(new Date('2026-12-12T15:00:00.000Z'));
    const client = openTaskApiWithClock('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11', clock).set(
      'X-CSRF-Token',
      'orpc'
    );
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Floor' } });
    const { id } = create.body.json;
    const stepId = create.body.json.steps[0].id;
    await client
      .post('/rpc/tasks/markStepDone')
      .send({ json: { id, stepId, timeSpentSeconds: 300 } });
    clock.currentTime = new Date('2026-12-12T15:01:00.000Z');

    await client.post('/rpc/tasks/restoreProgress').send({
      json: {
        id,
        status: 'ready',
        steps: [{ id: stepId, status: 'ready', timeSpentSeconds: null }],
        due: null,
        repeat: null,
        lastCompletedAt: null,
        completionCount: 0,
      },
    });
    const afterUndo = await client.post('/rpc/activityLog/list').send({ json: {} });
    clock.currentTime = new Date('2026-12-12T15:02:00.000Z');
    await client
      .post('/rpc/tasks/markStepDone')
      .send({ json: { id, stepId, timeSpentSeconds: 300 } });
    const afterRedo = await client.post('/rpc/activityLog/list').send({ json: {} });

    expect(
      afterUndo.body.json.filter(
        (event: { eventType: string }) => event.eventType === 'statusChanged'
      )
    ).toEqual([]);
    expect(
      afterRedo.body.json.filter(
        (event: { eventType: string }) => event.eventType === 'statusChanged'
      )
    ).toMatchObject([
      { itemType: 'step', itemId: stepId, occurredAt: '2026-12-12T15:02:00.000Z' },
      { itemType: 'task', itemId: id, occurredAt: '2026-12-12T15:02:00.000Z' },
    ]);
  });

  it('undoes the completion of "Water plants", bringing back its step statuses and earlier due date, and removes the events of that completion', async () => {
    const clock = new ClockClientFake(new Date('2026-06-04T16:00:00.000Z'));
    const client = openTaskApiWithClock('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11', clock).set(
      'X-CSRF-Token',
      'orpc'
    );
    await client.post('/rpc/dayAndTime/save').send({
      json: {
        dayStartsAt: '04:00',
        timeZoneMode: 'fixed',
        timeZone: 'America/New_York',
        firstDayOfWeek: 'monday',
      },
    });
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Water plants' } });
    const { id, steps } = create.body.json;
    const update = await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Water plants',
        groups: [],
        steps: [
          { id: steps[0].id, title: 'Fill the can', estimateSeconds: 120, groupId: null },
          { title: 'Water', estimateSeconds: 300, groupId: null },
        ],
        due: { date: '2026-06-01', time: '08:00', isOptional: false },
        repeat: {
          type: 'dueDates',
          ifMissed: 'oweAll',
          rule: { frequency: 'weekly', interval: 1, days: ['monday'] },
          ends: { type: 'never' },
        },
      },
    });
    const [fillStep, waterStep] = update.body.json.task.steps;
    clock.currentTime = new Date('2026-06-04T16:05:00.000Z');
    await client
      .post('/rpc/tasks/markStepDone')
      .send({ json: { id, stepId: fillStep.id, timeSpentSeconds: 180 } });
    const beforeCompletion = await client.post('/rpc/activityLog/list').send({ json: {} });
    clock.currentTime = new Date('2026-06-04T16:10:00.000Z');
    const completed = await client
      .post('/rpc/tasks/markStepDone')
      .send({ json: { id, stepId: waterStep.id, timeSpentSeconds: 240 } });
    clock.currentTime = new Date('2026-06-04T16:11:00.000Z');

    const restored = await client.post('/rpc/tasks/restoreProgress').send({
      json: {
        id,
        status: 'started',
        steps: [
          { id: fillStep.id, status: 'done', timeSpentSeconds: 180 },
          { id: waterStep.id, status: 'ready', timeSpentSeconds: null },
        ],
        due: { date: '2026-06-01', time: '08:00', isOptional: false },
        repeat: {
          type: 'dueDates',
          ifMissed: 'oweAll',
          rule: { frequency: 'weekly', interval: 1, days: ['monday'] },
          ends: { type: 'never' },
        },
        lastCompletedAt: null,
        completionCount: 0,
      },
    });
    const afterUndo = await client.post('/rpc/activityLog/list').send({ json: {} });

    expect([completed.status, restored.status]).toEqual([200, 200]);
    expect(completed.body.json.due).toEqual({
      date: '2026-06-08',
      time: '08:00',
      isOptional: false,
    });
    expect(restored.body.json).toMatchObject({
      status: 'started',
      due: { date: '2026-06-01', time: '08:00', isOptional: false },
      steps: [
        { id: fillStep.id, status: 'done', timeSpentSeconds: 180 },
        { id: waterStep.id, status: 'ready', timeSpentSeconds: null },
      ],
    });
    expect(afterUndo.body.json).toEqual(beforeCompletion.body.json);
  });

  it('refuses to restore a recurring task without a due date', async () => {
    const client = openTaskApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11').set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Water plants' } });
    const { id, steps } = create.body.json;
    await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Water plants',
        groups: [],
        steps: [{ id: steps[0].id, title: 'Fill the can', estimateSeconds: 120, groupId: null }],
        due: { date: '2026-06-01', time: null, isOptional: false },
        repeat: {
          type: 'dueDates',
          ifMissed: 'oweAll',
          rule: { frequency: 'weekly', interval: 1, days: ['monday'] },
          ends: { type: 'never' },
        },
      },
    });

    const restored = await client.post('/rpc/tasks/restoreProgress').send({
      json: {
        id,
        status: 'ready',
        steps: [{ id: steps[0].id, status: 'ready', timeSpentSeconds: null }],
        due: null,
        repeat: {
          type: 'dueDates',
          ifMissed: 'oweAll',
          rule: { frequency: 'weekly', interval: 1, days: ['monday'] },
          ends: { type: 'never' },
        },
        lastCompletedAt: null,
        completionCount: 0,
      },
    });
    const task = await client.post('/rpc/tasks/get').send({ json: { id } });

    expect(restored.status).toBe(400);
    expect(task.body.json.due).toEqual({ date: '2026-06-01', time: null, isOptional: false });
  });
});
