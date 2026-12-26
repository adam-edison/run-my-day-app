import { describe, expect, it } from 'vitest';

import { createTaskThroughApi } from '../_fixtures/task/task-api';

const userId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';

describe('saving only the changed fields of a task through the API', () => {
  it('keeps the due date when a later save has only a title', async () => {
    const { client, task } = await createTaskThroughApi(userId, 'Pay rent');
    const due = { date: '2026-12-18', time: null, isOptional: false };
    await client.post('/rpc/tasks/update').send({ json: { id: task.id, due } });

    const renamed = await client
      .post('/rpc/tasks/update')
      .send({ json: { id: task.id, title: 'Pay March rent' } });

    expect(renamed.status).toBe(200);
    expect(renamed.body.json.task).toMatchObject({ title: 'Pay March rent', due });
  });

  it('refuses to delete the last step, and says which rule it breaks', async () => {
    const { client, task } = await createTaskThroughApi(userId, 'Pay rent');
    const nothing = { added: [], changed: [], deletedIds: [] };

    const refused = await client.post('/rpc/tasks/update').send({
      json: {
        id: task.id,
        stepChanges: {
          groups: nothing,
          steps: { ...nothing, deletedIds: [task.steps[0].id] },
        },
      },
    });

    expect(refused.status).toBe(400);
    expect(refused.body.json.data.issues).toEqual([
      expect.objectContaining({ path: ['steps'], message: 'A task needs at least one step.' }),
    ]);
  });

  it('still accepts the save of an older app with every field and step', async () => {
    const { client, task } = await createTaskThroughApi(userId, 'Pay rent');

    const saved = await client.post('/rpc/tasks/update').send({
      json: {
        id: task.id,
        title: 'Pay March rent',
        priority: 'high',
        notes: 'By bank',
        groups: [],
        steps: [{ title: 'Open the bank', estimateSeconds: 60 }],
        due: null,
        repeat: null,
        editEventId: null,
      },
    });

    expect(saved.body.json.task).toMatchObject({
      title: 'Pay March rent',
      priority: 'high',
      notes: 'By bank',
      steps: [{ title: 'Open the bank', estimateSeconds: 60 }],
    });
  });
});
