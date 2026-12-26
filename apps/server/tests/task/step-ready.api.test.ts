import { describe, expect, it } from 'vitest';

import { openCleanKitchen } from '../_fixtures/task/clean-kitchen';

const floorId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e02';

describe('setting a step to Ready through the API', () => {
  it('opens the Done task again, and the History keeps the earlier 12 min', async () => {
    const { client, clock, id, dishesId } = await openCleanKitchen(floorId);
    await client
      .post('/rpc/tasks/markStepDone')
      .send({ json: { id, stepId: dishesId, timeSpentSeconds: 720 } });
    clock.currentTime = new Date('2026-12-12T15:01:00.000Z');
    const completed = await client
      .post('/rpc/tasks/complete')
      .send({ json: { id, keepsOpenSteps: true } });
    clock.currentTime = new Date('2026-12-12T15:02:00.000Z');

    const reopened = await client
      .post('/rpc/tasks/setStepReady')
      .send({ json: { id, stepId: dishesId } });
    const log = await client.post('/rpc/activityLog/list').send({ json: {} });
    const statusEvents = log.body.json
      .filter((event: { eventType: string }) => event.eventType === 'statusChanged')
      .map((event: { itemId: string; changes: unknown }) => [event.itemId, event.changes]);

    expect(completed.body.json).toMatchObject({
      status: 'done',
      steps: [{ status: 'done', timeSpentSeconds: 720 }, { status: 'ready' }],
    });
    expect(reopened.body.json).toMatchObject({
      status: 'ready',
      steps: [{ status: 'ready', timeSpentSeconds: null }, { status: 'ready' }],
    });
    expect(statusEvents).toEqual([
      [
        dishesId,
        { status: { old: 'ready', new: 'done' }, timeSpentSeconds: { old: null, new: 720 } },
      ],
      [id, { status: { old: 'ready', new: 'done' } }],
      [
        dishesId,
        { status: { old: 'done', new: 'ready' }, timeSpentSeconds: { old: 720, new: null } },
      ],
      [id, { status: { old: 'done', new: 'ready' } }],
    ]);
  });

  it('undoes the change, and removes only its rows from the History', async () => {
    const { client, clock, id, dishesId } = await openCleanKitchen(floorId);
    const changeId = '11111111-1111-4111-8111-111111111111';
    await client
      .post('/rpc/tasks/markStepDone')
      .send({ json: { id, stepId: dishesId, timeSpentSeconds: 720 } });
    clock.currentTime = new Date('2026-12-12T15:01:00.000Z');
    await client.post('/rpc/tasks/complete').send({ json: { id, keepsOpenSteps: true } });
    clock.currentTime = new Date('2026-12-12T15:02:00.000Z');
    await client.post('/rpc/tasks/setStepReady').send({ json: { id, stepId: dishesId, changeId } });

    const undone = await client
      .post('/rpc/tasks/undoCompletion')
      .send({ json: { id, completionId: changeId } });
    const log = await client.post('/rpc/activityLog/list').send({ json: {} });
    const statusEvents = log.body.json.filter(
      (event: { eventType: string }) => event.eventType === 'statusChanged'
    );

    expect(undone.body.json).toMatchObject({
      status: 'done',
      completionCount: 1,
      lastCompletedAt: '2026-12-12T15:01:00.000Z',
      steps: [{ status: 'done', timeSpentSeconds: 720 }, { status: 'ready' }],
    });
    expect(statusEvents.map((event: { itemId: string }) => event.itemId)).toEqual([dishesId, id]);
  });

  it('answers 423 for a step of an Archived task, and 404 for a step that is gone', async () => {
    const { client, id, dishesId } = await openCleanKitchen(floorId);
    const missing = await client
      .post('/rpc/tasks/setStepReady')
      .send({ json: { id, stepId: '33333333-3333-4333-8333-333333333333' } });
    await client.post('/rpc/tasks/update').send({ json: { id, status: 'archived' } });

    const locked = await client
      .post('/rpc/tasks/setStepReady')
      .send({ json: { id, stepId: dishesId } });

    expect([missing.status, locked.status]).toEqual([404, 423]);
  });
});

describe('completing a task with open steps through the API', () => {
  it('finishes the open steps when a waiting request does not name a choice', async () => {
    const { client, id } = await openCleanKitchen(floorId);

    const completed = await client.post('/rpc/tasks/complete').send({ json: { id } });

    expect(completed.body.json).toMatchObject({
      status: 'done',
      steps: [
        { status: 'done', timeSpentSeconds: 300 },
        { status: 'done', timeSpentSeconds: 300 },
      ],
    });
  });

  it('keeps the first completion in the History when the archive after the last one is undone', async () => {
    const { client, clock, id, dishesId } = await openCleanKitchen(floorId);
    const repeat = {
      type: 'dueDates',
      ifMissed: 'oweAll',
      rule: { frequency: 'daily', interval: 1, skipWeekends: false },
      ends: { type: 'onDate', date: '2026-12-13' },
    };
    const due = { date: '2026-12-12', time: null, isOptional: false };
    await client.post('/rpc/dayAndTime/save').send({
      json: {
        dayStartsAt: '04:00',
        timeZoneMode: 'fixed',
        timeZone: 'America/New_York',
        firstDayOfWeek: 'monday',
      },
    });
    await client.post('/rpc/tasks/update').send({ json: { id, due, repeat } });
    clock.currentTime = new Date('2026-12-12T16:00:00.000Z');
    await client.post('/rpc/tasks/complete').send({ json: { id } });
    clock.currentTime = new Date('2026-12-13T16:00:00.000Z');
    const last = await client
      .post('/rpc/tasks/complete')
      .send({ json: { id, keepsOpenSteps: true } });
    clock.currentTime = new Date('2026-12-13T16:01:00.000Z');
    await client.post('/rpc/tasks/update').send({ json: { id, status: 'archived' } });
    const before = await client.post('/rpc/activityLog/list').send({ json: {} });

    const undone = await client.post('/rpc/tasks/restoreProgress').send({
      json: {
        id,
        status: 'done',
        steps: [dishesId, floorId].map(stepId => ({
          id: stepId,
          status: 'ready',
          timeSpentSeconds: null,
        })),
        due: last.body.json.due,
        repeat: last.body.json.repeat,
        lastCompletedAt: last.body.json.lastCompletedAt,
      },
    });
    const after = await client.post('/rpc/activityLog/list').send({ json: {} });
    const idsAfter = after.body.json.map((event: { id: string }) => event.id);

    expect(last.body.json).toMatchObject({
      status: 'done',
      steps: [{ status: 'ready' }, { status: 'ready' }],
    });
    expect(undone.body.json).toMatchObject({ status: 'done', completionCount: 2 });
    expect(idsAfter).toEqual(
      expect.arrayContaining(before.body.json.map((event: { id: string }) => event.id))
    );
    expect(after.body.json.at(-1)).toMatchObject({
      itemId: id,
      changes: { status: { old: 'archived', new: 'done' } },
    });
  });

  it('refuses to mark an open step of the Done task done', async () => {
    const { client, id } = await openCleanKitchen(floorId);
    await client.post('/rpc/tasks/complete').send({ json: { id, keepsOpenSteps: true } });

    const marked = await client
      .post('/rpc/tasks/markStepDone')
      .send({ json: { id, stepId: floorId, timeSpentSeconds: 300 } });

    expect(marked.status).toBe(423);
  });
});
