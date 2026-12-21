import { describe, expect, it } from 'vitest';

import { createTabata, toTabataSteps, toTabataUpdate } from '../_fixtures/task/step-group-requests';

const roundId = '9a1b2c3d-4e5f-4a6b-8c7d-0e1f2a3b4c5d';

describe('step groups API', () => {
  it('saves the group Round with 8 loops around Work and Rest and reads it back', async () => {
    const { client, id, firstStepId } = await createTabata();
    const groups = [{ id: roundId, name: 'Round', loopCount: 8, position: 0 }];

    const update = await client
      .post('/rpc/tasks/update')
      .send(toTabataUpdate(id, groups, toTabataSteps(firstStepId, [roundId, roundId, null])));
    const get = await client.post('/rpc/tasks/get').send({ json: { id } });

    expect(update.status).toBe(200);
    expect(get.body.json.groups).toEqual(groups);
    expect(get.body.json.steps.map((step: { groupId: string | null }) => step.groupId)).toEqual([
      roundId,
      roundId,
      null,
    ]);
  });

  it('saves an empty group in its place between two steps', async () => {
    const { client, id, firstStepId } = await createTabata();
    const groups = [{ id: roundId, name: 'Round', loopCount: 8, position: 1 }];

    const update = await client
      .post('/rpc/tasks/update')
      .send(toTabataUpdate(id, groups, toTabataSteps(firstStepId, [null, null, null])));
    const get = await client.post('/rpc/tasks/get').send({ json: { id } });

    expect(update.status).toBe(200);
    expect(get.body.json.groups).toEqual(groups);
  });

  it('refuses the steps of one group that are not next to each other', async () => {
    const { client, id, firstStepId } = await createTabata();
    const groups = [{ id: roundId, name: 'Round', loopCount: 2, position: 0 }];

    const update = await client
      .post('/rpc/tasks/update')
      .send(toTabataUpdate(id, groups, toTabataSteps(firstStepId, [roundId, null, roundId])));

    expect(update.status).toBe(400);
  });

  it('refuses a step that names a group the task does not have', async () => {
    const { client, id, firstStepId } = await createTabata();

    const update = await client
      .post('/rpc/tasks/update')
      .send(toTabataUpdate(id, [], toTabataSteps(firstStepId, [roundId, null, null])));

    expect(update.status).toBe(400);
  });

  it('refuses a group of one 3 hour step with 9 loops, which is 27 hours', async () => {
    const { client, id, firstStepId } = await createTabata();
    const groups = [{ id: roundId, name: 'Round', loopCount: 9, position: 0 }];
    const steps = [
      { id: firstStepId, title: 'Drive', estimateSeconds: 3 * 3600, groupId: roundId },
    ];

    const update = await client.post('/rpc/tasks/update').send(toTabataUpdate(id, groups, steps));

    expect(update.status).toBe(400);
  });

  it('records the added group and the new step grouping in the activity log', async () => {
    const { client, id, firstStepId } = await createTabata();
    const groups = [{ id: roundId, name: 'Round', loopCount: 8, position: 0 }];
    await client
      .post('/rpc/tasks/update')
      .send(toTabataUpdate(id, groups, toTabataSteps(firstStepId, [roundId, roundId, null])));

    const list = await client.post('/rpc/activityLog/list').send({ json: {} });
    const events = list.body.json as { itemType: string; eventType: string; changes: object }[];

    expect(
      events.filter(event => event.itemType === 'group').map(event => [event.eventType])
    ).toEqual([['added']]);
    expect(events.find(event => event.itemType === 'group')?.changes).toEqual({
      name: { old: null, new: 'Round' },
      loopCount: { old: null, new: 8 },
    });
    expect(events.some(event => 'stepGroups' in event.changes)).toBe(true);
  });
});
