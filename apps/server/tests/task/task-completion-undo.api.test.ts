import { describe, expect, it } from 'vitest';

import { openCleanKitchen } from '../_fixtures/task/clean-kitchen';

const floorId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e02';

describe('undoing one completion through the API', () => {
  it('undoes only the step of that completion, and removes only its history', async () => {
    const { client, clock, id, dishesId } = await openCleanKitchen(floorId);
    const phoneChange = '11111111-1111-4111-8111-111111111111';
    const laptopChange = '22222222-2222-4222-8222-222222222222';
    await client.post('/rpc/tasks/markStepDone').send({
      json: { id, stepId: dishesId, timeSpentSeconds: null, changeId: phoneChange },
    });
    clock.currentTime = new Date('2026-12-12T15:01:00.000Z');
    const done = await client.post('/rpc/tasks/markStepDone').send({
      json: { id, stepId: floorId, timeSpentSeconds: null, changeId: laptopChange },
    });

    const undone = await client
      .post('/rpc/tasks/undoCompletion')
      .send({ json: { id, completionId: phoneChange } });
    const log = await client.post('/rpc/activityLog/list').send({ json: {} });
    const statusEvents = log.body.json.filter(
      (event: { eventType: string }) => event.eventType === 'statusChanged'
    );

    expect(done.body.json.status).toBe('done');
    expect(undone.body.json).toMatchObject({
      status: 'ready',
      lastCompletedAt: null,
      completionCount: 0,
      steps: [
        { id: dishesId, status: 'ready' },
        { id: floorId, status: 'done' },
      ],
    });
    expect(statusEvents.map((event: { itemId: string }) => event.itemId)).toEqual([floorId]);
  });

  it('refuses to undo a completion that the server never accepted', async () => {
    const { client, id } = await openCleanKitchen(floorId);

    const undo = await client
      .post('/rpc/tasks/undoCompletion')
      .send({ json: { id, completionId: '33333333-3333-4333-8333-333333333333' } });

    expect(undo.status).toBe(409);
  });
});
