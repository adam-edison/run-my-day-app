import { describe, expect, it } from 'vitest';

import { openTaskApi } from '../_fixtures/task/task-api';
import { toStepRequests } from '../_fixtures/task/step-requests';

describe('task due date API', () => {
  it('saves a due date with a due time and reads both back', async () => {
    const client = openTaskApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11').set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Submit form' } });
    const { id } = create.body.json;
    const steps = toStepRequests(create.body.json.steps);
    const update = await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Submit form',
        steps,
        due: { date: '2026-12-18', time: '17:00' },
        repeat: null,
        deviceTimeZone: 'America/New_York',
      },
    });
    const get = await client.post('/rpc/tasks/get').send({ json: { id } });
    const list = await client.post('/rpc/tasks/list').send({ json: {} });

    expect([create.status, update.status, get.status, list.status]).toEqual([200, 200, 200, 200]);
    expect(get.body.json.due).toEqual({ date: '2026-12-18', time: '17:00' });
    expect(list.body.json.map((task: { due: unknown }) => task.due)).toEqual([
      { date: '2026-12-18', time: '17:00' },
    ]);
  });

  it('clears a saved due date', async () => {
    const client = openTaskApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11').set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Submit form' } });
    const { id } = create.body.json;
    const steps = toStepRequests(create.body.json.steps);
    await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Submit form',
        steps,
        due: { date: '2026-12-18', time: null },
        repeat: null,
        deviceTimeZone: 'America/New_York',
      },
    });
    const cleared = await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Submit form',
        steps,
        due: null,
        repeat: null,
        deviceTimeZone: 'America/New_York',
      },
    });
    const get = await client.post('/rpc/tasks/get').send({ json: { id } });

    expect([cleared.status, get.status]).toEqual([200, 200]);
    expect(get.body.json.due).toBeNull();
  });

  it('refuses a due date that is not a calendar date and keeps the task without one', async () => {
    const client = openTaskApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11').set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Submit form' } });
    const { id } = create.body.json;
    const steps = toStepRequests(create.body.json.steps);
    const update = await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Submit form',
        steps,
        due: { date: '2026-02-30', time: null },
        repeat: null,
        deviceTimeZone: 'America/New_York',
      },
    });
    const get = await client.post('/rpc/tasks/get').send({ json: { id } });

    expect([update.status, get.status]).toEqual([400, 200]);
    expect(get.body.json.due).toBeNull();
  });
});
