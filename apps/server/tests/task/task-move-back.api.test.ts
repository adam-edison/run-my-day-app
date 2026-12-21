import { describe, expect, it } from 'vitest';

import { openTaskApi } from '../_fixtures/task/task-api';

describe('a Done task moves back to another status through the API', () => {
  it('resets Dishes and Counters of the Done "Clean kitchen" to Ready, keeps their real times in the History, and then saves "Floor"', async () => {
    const client = openTaskApi('8a2d6f7b-4c9e-4dbf-9a51-6c7d8e9fa0b1').set('X-CSRF-Token', 'orpc');
    const create = await client
      .post('/rpc/tasks/create')
      .send({ json: { title: 'Clean kitchen' } });
    const { id } = create.body.json;
    const withSteps = await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Clean kitchen',
        groups: [],
        steps: [
          {
            id: create.body.json.steps[0].id,
            title: 'Dishes',
            estimateSeconds: 600,
            groupId: null,
          },
          { title: 'Counters', estimateSeconds: 300, groupId: null },
        ],
        due: null,
        repeat: null,
        editEventId: null,
      },
    });
    const [dishes, counters] = withSteps.body.json.task.steps;
    await client
      .post('/rpc/tasks/markStepDone')
      .send({ json: { id, stepId: dishes.id, timeSpentSeconds: 720 } });
    const done = await client
      .post('/rpc/tasks/markStepDone')
      .send({ json: { id, stepId: counters.id, timeSpentSeconds: 300 } });
    const sameSteps = [
      { id: dishes.id, title: 'Dishes', estimateSeconds: 600, groupId: null },
      { id: counters.id, title: 'Counters', estimateSeconds: 300, groupId: null },
    ];
    const floorWhileDone = await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Clean kitchen',
        groups: [],
        steps: [...sameSteps, { title: 'Floor', estimateSeconds: 600, groupId: null }],
        due: null,
        repeat: null,
        editEventId: null,
      },
    });

    const movedBack = await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Clean kitchen',
        status: 'ready',
        steps: sameSteps,
        due: null,
        repeat: null,
        editEventId: null,
      },
    });
    const floorWhenReady = await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Clean kitchen',
        groups: [],
        steps: [...sameSteps, { title: 'Floor', estimateSeconds: 600, groupId: null }],
        due: null,
        repeat: null,
        editEventId: null,
      },
    });
    const list = await client.post('/rpc/activityLog/list').send({ json: {} });
    const statusEvents = list.body.json
      .filter((event: { eventType: string }) => event.eventType === 'statusChanged')
      .map((event: { itemId: string; changes: unknown }) => [event.itemId, event.changes]);

    expect(done.body.json.status).toBe('done');
    expect(floorWhileDone.status).toBe(423);
    expect(movedBack.status).toBe(200);
    expect(movedBack.body.json.task.status).toBe('ready');
    expect(
      movedBack.body.json.task.steps.map(
        (step: { title: string; status: string; timeSpentSeconds: number | null }) => [
          step.title,
          step.status,
          step.timeSpentSeconds,
        ]
      )
    ).toEqual([
      ['Dishes', 'ready', null],
      ['Counters', 'ready', null],
    ]);
    expect(floorWhenReady.status).toBe(200);
    expect(floorWhenReady.body.json.task.steps[2]).toMatchObject({
      title: 'Floor',
      status: 'ready',
    });
    expect(statusEvents).toEqual([
      [
        dishes.id,
        { status: { old: 'ready', new: 'done' }, timeSpentSeconds: { old: null, new: 720 } },
      ],
      [
        counters.id,
        { status: { old: 'ready', new: 'done' }, timeSpentSeconds: { old: null, new: 300 } },
      ],
      [id, { status: { old: 'ready', new: 'done' } }],
      [
        dishes.id,
        { status: { old: 'done', new: 'ready' }, timeSpentSeconds: { old: 720, new: null } },
      ],
      [
        counters.id,
        { status: { old: 'done', new: 'ready' }, timeSpentSeconds: { old: 300, new: null } },
      ],
      [id, { status: { old: 'done', new: 'ready' } }],
    ]);
  });
});
