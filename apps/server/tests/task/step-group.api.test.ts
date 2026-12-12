import { describe, expect, it } from 'vitest';

import { openTaskApi } from '../_fixtures/task/task-api';

describe('step group API', () => {
  it('saves the Tabata task with Round nested in Set and returns each step in its group', async () => {
    const client = openTaskApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11').set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Tabata' } });
    const { id, steps } = create.body.json;
    const update = await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Tabata',
        steps: [
          { id: steps[0].id, title: 'Work', estimateSeconds: 20, groupKey: 'round' },
          { title: 'Rest', estimateSeconds: 10, groupKey: 'round' },
          { title: 'Set break', estimateSeconds: 60, groupKey: 'set' },
        ],
        groups: [
          { key: 'set', title: 'Set', loopCount: 3, parentKey: null },
          { key: 'round', title: 'Round', loopCount: 8, parentKey: 'set' },
        ],
      },
    });

    expect(update.status).toBe(200);
    const [set, round] = update.body.json.groups;
    expect(update.body.json.groups).toEqual([
      { id: expect.any(String), title: 'Set', loopCount: 3, parentGroupId: null },
      { id: expect.any(String), title: 'Round', loopCount: 8, parentGroupId: set.id },
    ]);
    expect(
      update.body.json.steps.map((step: { title: string; groupId: string }) => [
        step.title,
        step.groupId,
      ])
    ).toEqual([
      ['Work', round.id],
      ['Rest', round.id],
      ['Set break', set.id],
    ]);
  });

  it('keeps the saved groups when a save leaves out the groups', async () => {
    const client = openTaskApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11').set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Workout' } });
    const { id, steps } = create.body.json;
    const grouped = await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Workout',
        steps: [{ id: steps[0].id, title: 'Squats', estimateSeconds: 60, groupKey: 'circuit' }],
        groups: [{ key: 'circuit', title: 'Circuit', loopCount: 3, parentKey: null }],
      },
    });
    const renamed = await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Workout',
        steps: [{ id: steps[0].id, title: 'Deep squats', estimateSeconds: 60 }],
      },
    });

    expect([grouped.status, renamed.status]).toEqual([200, 200]);
    expect(renamed.body.json.groups).toEqual(grouped.body.json.groups);
    expect(renamed.body.json.steps[0].groupId).toBe(grouped.body.json.groups[0].id);
  });

  it('refuses a save that splits a saved group when it leaves out the groups', async () => {
    const client = openTaskApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11').set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Workout' } });
    const { id, steps } = create.body.json;
    const grouped = await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Workout',
        steps: [
          { id: steps[0].id, title: 'Squats', estimateSeconds: 60, groupKey: 'circuit' },
          { title: 'Lunges', estimateSeconds: 60, groupKey: 'circuit' },
        ],
        groups: [{ key: 'circuit', title: 'Circuit', loopCount: 3, parentKey: null }],
      },
    });
    const [squats, lunges] = grouped.body.json.steps;
    const split = await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Workout',
        steps: [
          { id: squats.id, title: 'Squats', estimateSeconds: 60 },
          { title: 'Water', estimateSeconds: 30 },
          { id: lunges.id, title: 'Lunges', estimateSeconds: 60 },
        ],
      },
    });

    expect([grouped.status, split.status]).toEqual([200, 400]);
    expect(split.body.json.message).toBe("Keep each group's steps next to each other.");
  });

  it('lists grouping a step as an edit of the steps and the groups', async () => {
    const client = openTaskApi(
      '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      new Date('2026-12-10T16:00:00.000Z')
    ).set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Workout' } });
    const { id, steps } = create.body.json;
    const update = await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Workout',
        steps: [{ id: steps[0].id, title: 'Workout', estimateSeconds: 300, groupKey: 'circuit' }],
        groups: [{ key: 'circuit', title: 'Circuit', loopCount: 3, parentKey: null }],
      },
    });
    const list = await client.post('/rpc/activityLog/list').send({ json: {} });
    const groupId = update.body.json.groups[0].id;

    expect([create.status, update.status, list.status]).toEqual([200, 200, 200]);
    expect(list.body.json.slice(1)).toEqual([
      {
        id: expect.any(String),
        occurredAt: '2026-12-10T16:00:00.000Z',
        itemType: 'task',
        itemId: id,
        eventType: 'edited',
        changes: {
          steps: {
            old: [
              {
                id: steps[0].id,
                title: 'Workout',
                estimateSeconds: 300,
                loopCount: 1,
                groupId: null,
              },
            ],
            new: [
              { id: steps[0].id, title: 'Workout', estimateSeconds: 300, loopCount: 1, groupId },
            ],
          },
          groups: {
            old: [],
            new: [{ id: groupId, title: 'Circuit', loopCount: 3, parentGroupId: null }],
          },
        },
      },
    ]);
  });
});
