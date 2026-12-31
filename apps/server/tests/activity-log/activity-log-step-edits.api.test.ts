import { describe, expect, it } from 'vitest';

import { ClockClientFake } from '../_fakes/clock/clock-client.fake';
import { openTaskApiWithClock } from '../_fixtures/task/task-api';

describe('step edits in the activity log', () => {
  it('records "Mop floor" as one added event and "Wash dishes" as one edit, both as step events', async () => {
    const clock = new ClockClientFake(new Date('2026-12-12T11:00:00.000Z'));
    const client = openTaskApiWithClock('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11', clock).set(
      'X-CSRF-Token',
      'orpc'
    );
    const create = await client
      .post('/rpc/tasks/create')
      .send({ json: { title: 'Clean kitchen' } });
    const { id } = create.body.json;
    const dishesId = create.body.json.steps[0].id;
    const floorId = '6e8a0c2d-4f6b-4d8e-a0b1-c2d3e4f5a6b7';
    const editEventId = '3c5e7a9b-2d4f-4b6c-8d0e-1f2a3b4c5d6e';
    const dishes = {
      id: dishesId,
      title: 'Clean kitchen',
      estimateSeconds: 300,
      loopCount: 1,
      waitForDone: false,
      groupId: null,
    };

    await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Clean kitchen',
        groups: [],
        steps: [
          dishes,
          {
            id: floorId,
            title: 'Floor',
            estimateSeconds: 300,
            loopCount: 1,
            waitForDone: false,
            groupId: null,
          },
        ],
        due: null,
        repeat: null,
        editEventId,
      },
    });
    clock.currentTime = new Date('2026-12-12T11:01:00.000Z');
    await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Clean kitchen',
        groups: [],
        steps: [
          dishes,
          {
            id: floorId,
            title: 'Mop floor',
            estimateSeconds: 300,
            loopCount: 1,
            waitForDone: false,
            groupId: null,
          },
        ],
        due: null,
        repeat: null,
        editEventId,
      },
    });
    clock.currentTime = new Date('2026-12-12T11:02:00.000Z');
    await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Clean kitchen',
        groups: [],
        steps: [
          { ...dishes, title: 'Wash dishes' },
          {
            id: floorId,
            title: 'Mop floor',
            estimateSeconds: 300,
            loopCount: 1,
            waitForDone: false,
            groupId: null,
          },
        ],
        due: null,
        repeat: null,
        editEventId,
      },
    });
    const list = await client.post('/rpc/activityLog/list').send({ json: {} });

    expect(list.body.json.slice(1)).toEqual([
      {
        id: expect.any(String),
        occurredAt: '2026-12-12T11:01:00.000Z',
        itemType: 'step',
        itemId: floorId,
        eventType: 'added',
        changes: {
          title: { old: null, new: 'Mop floor' },
          estimateSeconds: { old: null, new: 300 },
          loopCount: { old: null, new: 1 },
          waitForDone: { old: null, new: false },
          announcesStart: { old: null, new: true },
        },
      },
      {
        id: expect.any(String),
        occurredAt: '2026-12-12T11:02:00.000Z',
        itemType: 'step',
        itemId: dishesId,
        eventType: 'edited',
        changes: { title: { old: 'Clean kitchen', new: 'Wash dishes' } },
      },
    ]);
  });

  it('leaves no event for a step added and then deleted in one visit', async () => {
    const clock = new ClockClientFake(new Date('2026-12-12T11:00:00.000Z'));
    const client = openTaskApiWithClock('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11', clock).set(
      'X-CSRF-Token',
      'orpc'
    );
    const create = await client
      .post('/rpc/tasks/create')
      .send({ json: { title: 'Clean kitchen' } });
    const { id } = create.body.json;
    const dishes = {
      id: create.body.json.steps[0].id,
      title: 'Clean kitchen',
      estimateSeconds: 300,
      loopCount: 1,
      waitForDone: false,
      groupId: null,
    };
    const floor = {
      id: '6e8a0c2d-4f6b-4d8e-a0b1-c2d3e4f5a6b7',
      title: 'Floor',
      estimateSeconds: 300,
      loopCount: 1,
      waitForDone: false,
      groupId: null,
    };
    const editEventId = '3c5e7a9b-2d4f-4b6c-8d0e-1f2a3b4c5d6e';

    await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Clean kitchen',
        groups: [],
        steps: [dishes, floor],
        due: null,
        repeat: null,
        editEventId,
      },
    });
    clock.currentTime = new Date('2026-12-12T11:01:00.000Z');
    await client.post('/rpc/tasks/update').send({
      json: { id, title: 'Clean kitchen', steps: [dishes], due: null, repeat: null, editEventId },
    });
    const list = await client.post('/rpc/activityLog/list').send({ json: {} });

    expect(list.body.json.slice(1)).toEqual([]);
  });
});
