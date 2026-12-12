import { describe, expect, it } from 'vitest';

import { openTaskApi } from '../_fixtures/task/task-api';

describe('task notes API', () => {
  it('gives a new task empty notes', async () => {
    const client = openTaskApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11').set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Fix sink' } });

    expect(create.status).toBe(200);
    expect(create.body.json.notes).toBe('');
  });

  it('reads back saved notes from get and list', async () => {
    const client = openTaskApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11').set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Fix sink' } });
    const { id, steps } = create.body.json;
    const notes = '## Parts\n\n- Washer\n- [Install video](https://example.com/faucet)';
    const update = await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Fix sink',
        notes,
        steps: [{ id: steps[0].id, title: 'Fix sink', estimateSeconds: 300 }],
        due: null,
        repeat: null,
      },
    });
    const get = await client.post('/rpc/tasks/get').send({ json: { id } });
    const list = await client.post('/rpc/tasks/list').send({ json: {} });

    expect([update.status, get.status, list.status]).toEqual([200, 200, 200]);
    expect(update.body.json.notes).toBe(notes);
    expect(get.body.json.notes).toBe(notes);
    expect(list.body.json[0].notes).toBe(notes);
  });

  it('keeps the saved notes when a save leaves them out', async () => {
    const client = openTaskApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11').set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Fix sink' } });
    const { id, steps } = create.body.json;
    const stepRequests = [{ id: steps[0].id, title: 'Fix sink', estimateSeconds: 300 }];
    await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Fix sink',
        notes: 'Buy a washer',
        steps: stepRequests,
        due: null,
        repeat: null,
      },
    });
    const rename = await client
      .post('/rpc/tasks/update')
      .send({ json: { id, title: 'Fix the sink', steps: stepRequests, due: null, repeat: null } });

    expect(rename.status).toBe(200);
    expect(rename.body.json.notes).toBe('Buy a washer');
  });

  it('records a notes edit in the activity log with the old and new notes', async () => {
    const client = openTaskApi(
      '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      new Date('2026-12-10T10:00:00.000Z')
    ).set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Fix sink' } });
    const { id, steps } = create.body.json;
    const update = await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Fix sink',
        notes: 'Buy a washer',
        steps: [{ id: steps[0].id, title: 'Fix sink', estimateSeconds: 300 }],
        due: null,
        repeat: null,
      },
    });
    const list = await client.post('/rpc/activityLog/list').send({ json: {} });

    expect([update.status, list.status]).toEqual([200, 200]);
    expect(list.body.json[1]).toEqual({
      id: expect.any(String),
      occurredAt: '2026-12-10T10:00:00.000Z',
      itemType: 'task',
      itemId: id,
      eventType: 'edited',
      changes: { notes: { old: '', new: 'Buy a washer' } },
    });
  });
});
