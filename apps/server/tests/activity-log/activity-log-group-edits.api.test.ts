import { describe, expect, it } from 'vitest';

import { createTabata, toTabataUpdate } from '../_fixtures/task/step-group-requests';

const roundId = '9a1b2c3d-4e5f-4a6b-8c7d-0e1f2a3b4c5d';
const restId = '8a2d3e4f-5c6b-4d7e-9fa0-1b2c3d4e5f60';
const setBreakId = '6e8a0c2d-4f6b-4d8e-a0b1-c2d3e4f5a6b7';

describe('step group edits in the activity log', () => {
  it('records a rename and new loops as one edit of the group, a step moved into it as an edit of only the task, and an ungrouping as a deleted group', async () => {
    const { client, id, firstStepId } = await createTabata();
    const work = { id: firstStepId, title: 'Work', estimateSeconds: 20, groupId: roundId };
    const rest = { id: restId, title: 'Rest', estimateSeconds: 10, groupId: roundId };
    const setBreak = { id: setBreakId, title: 'Set break', estimateSeconds: 60, groupId: null };
    const round = { id: roundId, name: 'Round', loopCount: 8, position: 0 };
    const [first, second, third, fourth] = [
      '3c5e7a9b-2d4f-4b6c-8d0e-1f2a3b4c5d6e',
      '4d6f8a0b-3e5a-4c7d-9e1f-2a3b4c5d6e7f',
      '5a7c9e1f-3b5d-4f7a-9c1e-3f5a7c9e1b3d',
      '6b8d0f2a-4c6e-4a8b-8d2f-4a6b8c0d2e4f',
    ];
    const steps = [work, rest, setBreak];
    const saves = [
      { editEventId: first, groups: [round], steps },
      { editEventId: second, groups: [{ ...round, name: 'Set' }], steps },
      { editEventId: second, groups: [{ ...round, name: 'Set', loopCount: 4 }], steps },
      {
        editEventId: third,
        groups: [{ ...round, name: 'Set', loopCount: 4 }],
        steps: [work, { ...setBreak, groupId: roundId }, rest],
      },
      {
        editEventId: fourth,
        groups: [],
        steps: [work, setBreak, rest].map(step => ({ ...step, groupId: null })),
      },
    ];
    const statuses = [];
    for (const { editEventId, groups, steps: savedSteps } of saves) {
      const { json } = toTabataUpdate(id, groups, savedSteps);
      const update = await client
        .post('/rpc/tasks/update')
        .send({ json: { ...json, editEventId } });
      statuses.push(update.status);
    }

    const list = await client.post('/rpc/activityLog/list').send({ json: {} });
    const events = list.body.json as { itemType: string; eventType: string; changes: object }[];

    expect(statuses).toEqual([200, 200, 200, 200, 200]);
    expect(
      events
        .filter(event => event.itemType === 'group')
        .map(({ eventType, changes }) => ({ eventType, changes }))
    ).toEqual([
      {
        eventType: 'added',
        changes: { name: { old: null, new: 'Round' }, loopCount: { old: null, new: 8 } },
      },
      {
        eventType: 'edited',
        changes: { name: { old: 'Round', new: 'Set' }, loopCount: { old: 8, new: 4 } },
      },
      {
        eventType: 'deleted',
        changes: { name: { old: 'Set', new: null }, loopCount: { old: 4, new: null } },
      },
    ]);
    expect(
      events
        .filter(event => event.itemType === 'task' && event.eventType === 'edited')
        .map(event => 'stepGroups' in event.changes)
    ).toEqual([true, true, true]);
  });

  it('keeps the done event of "Work" with its 60 seconds after "Work" is deleted', async () => {
    const { client, id, firstStepId } = await createTabata();
    const setBreak = { id: setBreakId, title: 'Set break', estimateSeconds: 60, groupId: null };
    const work = { id: firstStepId, title: 'Work', estimateSeconds: 20, groupId: null };
    await client.post('/rpc/tasks/update').send(toTabataUpdate(id, [], [work, setBreak]));
    await client
      .post('/rpc/tasks/markStepDone')
      .send({ json: { id, stepId: firstStepId, timeSpentSeconds: 60 } });

    const update = await client.post('/rpc/tasks/update').send(toTabataUpdate(id, [], [setBreak]));
    const list = await client.post('/rpc/activityLog/list').send({ json: {} });

    expect(update.body.json.task.steps).toMatchObject([{ title: 'Set break' }]);
    expect(list.body.json).toContainEqual(
      expect.objectContaining({
        itemId: firstStepId,
        eventType: 'statusChanged',
        changes: expect.objectContaining({
          status: { old: 'ready', new: 'done' },
          timeSpentSeconds: { old: null, new: 60 },
        }),
      })
    );
  });
});
