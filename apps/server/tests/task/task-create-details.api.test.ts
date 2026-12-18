import { describe, expect, it } from 'vitest';

import { openTaskApi } from '../_fixtures/task/task-api';

const weeklyRepeat = {
  type: 'dueDates',
  ifMissed: 'oweAll',
  rule: { frequency: 'weekly', interval: 1, days: ['friday'] },
  ends: { type: 'never' },
};

describe('task creation with details API', () => {
  it('creates a Ready task with no priority or due date when only a title is sent', async () => {
    const client = openTaskApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11').set('X-CSRF-Token', 'orpc');

    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Submit form' } });

    expect(create.status).toBe(200);
    expect(create.body.json).toMatchObject({
      status: 'ready',
      priority: 'none',
      due: null,
      repeat: null,
    });
  });

  it('creates a task with a chosen status, priority, due date, and repeat, and reads them back', async () => {
    const client = openTaskApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11').set('X-CSRF-Token', 'orpc');

    const create = await client.post('/rpc/tasks/create').send({
      json: {
        title: 'Confirm catering',
        status: 'started',
        priority: 'high',
        due: { date: '2026-12-18', time: '12:00', isOptional: false },
        repeat: weeklyRepeat,
      },
    });
    const get = await client.post('/rpc/tasks/get').send({ json: { id: create.body.json.id } });

    expect([create.status, get.status]).toEqual([200, 200]);
    expect(get.body.json).toMatchObject({
      title: 'Confirm catering',
      status: 'started',
      priority: 'high',
      due: { date: '2026-12-18', time: '12:00', isOptional: false },
      repeat: weeklyRepeat,
    });
  });

  it('refuses a Done status for a new task', async () => {
    const client = openTaskApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11').set('X-CSRF-Token', 'orpc');

    const create = await client
      .post('/rpc/tasks/create')
      .send({ json: { title: 'Submit form', status: 'done' } });
    const list = await client.post('/rpc/tasks/list').send({ json: {} });

    expect(create.status).toBe(400);
    expect(list.body.json).toEqual([]);
  });

  it('refuses a repeat without a due date', async () => {
    const client = openTaskApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11').set('X-CSRF-Token', 'orpc');

    const create = await client
      .post('/rpc/tasks/create')
      .send({ json: { title: 'Take out recycling', due: null, repeat: weeklyRepeat } });

    expect(create.status).toBe(400);
  });
});
