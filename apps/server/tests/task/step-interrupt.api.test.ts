import { describe, expect, it } from 'vitest';

import { openCleanKitchen } from '../_fixtures/task/clean-kitchen';

const floorId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e02';

describe('interrupting a step through the API', () => {
  it('keeps 1 min elapsed, records the new status, and changes nothing else', async () => {
    const { client, id, dishesId } = await openCleanKitchen(floorId);

    const interrupted = await client
      .post('/rpc/tasks/interruptStep')
      .send({ json: { id, stepId: dishesId, elapsedSeconds: 60, completionCount: 0 } });
    const log = await client.post('/rpc/activityLog/list').send({ json: {} });
    const statusEvents = log.body.json
      .filter((event: { eventType: string }) => event.eventType === 'statusChanged')
      .map((event: { itemId: string; changes: unknown }) => [event.itemId, event.changes]);

    expect(interrupted.status).toBe(200);
    expect(interrupted.body.json).toMatchObject({
      status: 'ready',
      steps: [
        { status: 'interrupted', elapsedSeconds: 60, timeSpentSeconds: null },
        { status: 'ready' },
      ],
    });
    expect(statusEvents).toEqual([[dishesId, { status: { old: 'ready', new: 'interrupted' } }]]);
  });

  it('names the run that a block end or a stop cut off in both status changes', async () => {
    const { client, id, dishesId } = await openCleanKitchen(floorId);
    const runId = '9d1e2f3a-4b5c-4d6e-8f7a-0b1c2d3e4f5a';
    const request = { id, stepId: dishesId, runId };

    await client
      .post('/rpc/tasks/interruptStep')
      .send({ json: { ...request, elapsedSeconds: 60, completionCount: 0 } });
    await client.post('/rpc/tasks/setStepReady').send({ json: request });
    const log = await client.post('/rpc/activityLog/list').send({ json: {} });

    const statusEvents = log.body.json.filter(
      (event: { eventType: string }) => event.eventType === 'statusChanged'
    );
    expect(statusEvents).toMatchObject([
      { runId, changes: { status: { old: 'ready', new: 'interrupted' } } },
      { runId, changes: { status: { old: 'interrupted', new: 'ready' } } },
    ]);
  });

  it('keeps a step done when it was finished before the interruption arrived', async () => {
    const { client, id, dishesId } = await openCleanKitchen(floorId);
    await client
      .post('/rpc/tasks/markStepDone')
      .send({ json: { id, stepId: dishesId, timeSpentSeconds: 720 } });

    const interrupted = await client
      .post('/rpc/tasks/interruptStep')
      .send({ json: { id, stepId: dishesId, elapsedSeconds: 60, completionCount: 0 } });

    expect(interrupted.status).toBe(200);
    expect(interrupted.body.json.steps[0]).toMatchObject({ status: 'done', timeSpentSeconds: 720 });
  });

  it('refuses a step that the task does not have', async () => {
    const { client, id } = await openCleanKitchen(floorId);

    const refused = await client.post('/rpc/tasks/interruptStep').send({
      json: {
        id,
        stepId: '11111111-1111-4111-8111-111111111111',
        elapsedSeconds: 60,
        completionCount: 0,
      },
    });

    expect(refused.status).toBe(404);
  });
});
