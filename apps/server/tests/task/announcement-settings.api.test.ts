import { describe, expect, it } from 'vitest';

import { openTaskApi } from '../_fixtures/task/task-api';

const userId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
const nothing = { added: [], changed: [], deletedIds: [] };

describe('announcement settings API', () => {
  it('records the changed setting of a step and of a task as one edit each in the activity log', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Write report' } });
    const { id, steps } = create.body.json;
    const stepId = steps[0].id;
    const changed = [{ id: stepId, announcesStart: false }];

    await client.post('/rpc/tasks/update').send({
      json: {
        id,
        announcesResuming: false,
        stepChanges: { groups: nothing, steps: { ...nothing, changed } },
      },
    });
    const list = await client.post('/rpc/activityLog/list').send({ json: {} });

    expect(list.body.json.slice(1)).toEqual([
      expect.objectContaining({
        itemType: 'task',
        itemId: id,
        eventType: 'edited',
        changes: { announcesResuming: { old: true, new: false } },
      }),
      expect.objectContaining({
        itemType: 'step',
        itemId: stepId,
        eventType: 'edited',
        changes: { announcesStart: { old: true, new: false } },
      }),
    ]);
  });

  it('refuses a setting that is not true or false, and a changed setting of a Done task', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Write report' } });
    const { id, steps } = create.body.json;

    const wrongValue = await client
      .post('/rpc/tasks/update')
      .send({ json: { id, announcesResuming: 'yes' } });
    await client
      .post('/rpc/tasks/markStepDone')
      .send({ json: { id, stepId: steps[0].id, timeSpentSeconds: null } });
    const locked = await client
      .post('/rpc/tasks/update')
      .send({ json: { id, announcesResuming: false } });

    expect([wrongValue.status, locked.status]).toEqual([400, 423]);
  });
});
