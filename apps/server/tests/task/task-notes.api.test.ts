import { describe, expect, it } from 'vitest';

import { openTaskApi } from '../_fixtures/task/task-api';

describe('task notes API', () => {
  it('gives a new task empty notes', async () => {
    const client = openTaskApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11').set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Fix sink' } });
    const get = await client.post('/rpc/tasks/get').send({ json: { id: create.body.json.id } });

    expect([create.status, get.status]).toEqual([200, 200]);
    expect([create.body.json.notes, get.body.json.notes]).toEqual(['', '']);
  });

  it('saves Markdown notes and reads them back as typed', async () => {
    const client = openTaskApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11').set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Fix sink' } });
    const { id, steps } = create.body.json;
    const update = await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Fix sink',
        notes: '## Parts\n\n- Washer\n\n<details>\n<summary>Old</summary>\nWX-12\n</details>',
        steps: [{ id: steps[0].id, title: 'Fix sink', estimateSeconds: 300 }],
        due: null,
        repeat: null,
      },
    });
    const get = await client.post('/rpc/tasks/get').send({ json: { id } });

    expect([update.status, get.status]).toEqual([200, 200]);
    expect(get.body.json.notes).toBe(
      '## Parts\n\n- Washer\n\n<details>\n<summary>Old</summary>\nWX-12\n</details>'
    );
  });

  it('refuses notes with a null character and keeps the saved notes', async () => {
    const client = openTaskApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11').set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Fix sink' } });
    const { id, steps } = create.body.json;
    const update = await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Fix sink',
        notes: 'Buy a\u0000washer',
        steps: [{ id: steps[0].id, title: 'Fix sink', estimateSeconds: 300 }],
        due: null,
        repeat: null,
      },
    });
    const get = await client.post('/rpc/tasks/get').send({ json: { id } });

    expect([update.status, get.status]).toEqual([400, 200]);
    expect(get.body.json.notes).toBe('');
  });

  it('keeps the notes when a save leaves them out and when a step is marked done', async () => {
    const client = openTaskApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11').set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Fix sink' } });
    const { id, steps } = create.body.json;
    const stepRequests = [{ id: steps[0].id, title: 'Fix sink', estimateSeconds: 300 }];
    await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Fix sink',
        notes: '- Washer',
        steps: stepRequests,
        due: null,
        repeat: null,
      },
    });
    const rename = await client.post('/rpc/tasks/update').send({
      json: { id, title: 'Fix the sink', steps: stepRequests, due: null, repeat: null },
    });
    const marked = await client.post('/rpc/tasks/markStepDone').send({
      json: { id, stepId: steps[0].id, timeSpentSeconds: null },
    });

    expect([rename.status, marked.status]).toEqual([200, 200]);
    expect([rename.body.json.task.notes, marked.body.json.notes]).toEqual(['- Washer', '- Washer']);
  });

  it('records a notes edit with the old and new notes in the activity log', async () => {
    const client = openTaskApi(
      '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      new Date('2026-12-16T16:00:00.000Z')
    ).set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Fix sink' } });
    const { id, steps } = create.body.json;
    await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Fix sink',
        notes: '- Washer',
        steps: [{ id: steps[0].id, title: 'Fix sink', estimateSeconds: 300 }],
        due: null,
        repeat: null,
      },
    });
    const list = await client.post('/rpc/activityLog/list').send({ json: {} });

    expect(list.status).toBe(200);
    expect(list.body.json.at(-1)).toEqual({
      id: expect.any(String),
      occurredAt: '2026-12-16T16:00:00.000Z',
      itemType: 'task',
      itemId: id,
      eventType: 'edited',
      changes: { notes: { old: '', new: '- Washer' } },
    });
  });

  it('records the notes as an old value when the task is deleted', async () => {
    const client = openTaskApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11').set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Fix sink' } });
    const { id, steps } = create.body.json;
    await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Fix sink',
        notes: '- Washer',
        steps: [{ id: steps[0].id, title: 'Fix sink', estimateSeconds: 300 }],
        due: null,
        repeat: null,
      },
    });
    const deleted = await client.post('/rpc/tasks/delete').send({ json: { id } });
    const list = await client.post('/rpc/activityLog/list').send({ json: {} });

    expect([deleted.status, list.status]).toEqual([200, 200]);
    expect(list.body.json.at(-1)).toMatchObject({
      itemId: id,
      eventType: 'deleted',
      changes: { notes: { old: '- Washer', new: null } },
    });
  });
});
