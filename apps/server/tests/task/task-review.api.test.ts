import { describe, expect, it } from 'vitest';

import { openTaskApi } from '../_fixtures/task/task-api';

describe('inbox review API', () => {
  it('accepts the Inbox task "Call the dentist" and moves it to Ready', async () => {
    const client = openTaskApi('6a1d2c3b-4e5f-4a6b-8c7d-9e0f1a2b3c4d').set('X-CSRF-Token', 'orpc');
    const create = await client
      .post('/rpc/tasks/create')
      .send({ json: { title: 'Call the dentist', status: 'inbox' } });
    const { id } = create.body.json;

    const review = await client
      .post('/rpc/tasks/review')
      .send({ json: { id, review: { action: 'accept' } } });
    const get = await client.post('/rpc/tasks/get').send({ json: { id } });

    expect([create.status, review.status, get.status]).toEqual([200, 200, 200]);
    expect([create.body.json.status, review.body.json.status, get.body.json.status]).toEqual([
      'inbox',
      'ready',
      'ready',
    ]);
  });

  it('declines an Inbox task and moves it to Canceled', async () => {
    const client = openTaskApi('6a1d2c3b-4e5f-4a6b-8c7d-9e0f1a2b3c4d').set('X-CSRF-Token', 'orpc');
    const create = await client
      .post('/rpc/tasks/create')
      .send({ json: { title: 'Buy a new kettle', status: 'inbox' } });

    const review = await client
      .post('/rpc/tasks/review')
      .send({ json: { id: create.body.json.id, review: { action: 'decline' } } });

    expect(review.status).toBe(200);
    expect(review.body.json.status).toBe('canceled');
  });

  it('marks an Inbox task as a duplicate of "Call the dentist", cancels it, and links it', async () => {
    const client = openTaskApi('6a1d2c3b-4e5f-4a6b-8c7d-9e0f1a2b3c4d').set('X-CSRF-Token', 'orpc');
    const existing = await client
      .post('/rpc/tasks/create')
      .send({ json: { title: 'Call the dentist', status: 'ready' } });
    const create = await client
      .post('/rpc/tasks/create')
      .send({ json: { title: 'Phone the dentist', status: 'inbox' } });
    const existingId = existing.body.json.id;

    const review = await client.post('/rpc/tasks/review').send({
      json: {
        id: create.body.json.id,
        review: { action: 'markDuplicate', duplicateOfTaskId: existingId },
      },
    });

    expect(review.status).toBe(200);
    expect(review.body.json.status).toBe('canceled');
    expect(review.body.json.duplicateOf).toEqual({ id: existingId, title: 'Call the dentist' });
  });

  it('snoozes an Inbox task until a chosen time and keeps the Inbox status', async () => {
    const client = openTaskApi('6a1d2c3b-4e5f-4a6b-8c7d-9e0f1a2b3c4d').set('X-CSRF-Token', 'orpc');
    const create = await client
      .post('/rpc/tasks/create')
      .send({ json: { title: 'Renew passport', status: 'inbox' } });

    const review = await client.post('/rpc/tasks/review').send({
      json: {
        id: create.body.json.id,
        review: { action: 'snooze', snoozedUntil: '2026-12-11T14:00:00.000Z' },
      },
    });

    expect(review.status).toBe(200);
    expect(review.body.json.status).toBe('inbox');
    expect(review.body.json.snoozedUntil).toBe('2026-12-11T14:00:00.000Z');
  });

  it('leaves a task that another device already accepted as it is', async () => {
    const client = openTaskApi('6a1d2c3b-4e5f-4a6b-8c7d-9e0f1a2b3c4d').set('X-CSRF-Token', 'orpc');
    const create = await client
      .post('/rpc/tasks/create')
      .send({ json: { title: 'Call the dentist', status: 'inbox' } });
    const { id } = create.body.json;
    await client.post('/rpc/tasks/review').send({ json: { id, review: { action: 'accept' } } });

    const review = await client
      .post('/rpc/tasks/review')
      .send({ json: { id, review: { action: 'decline' } } });

    expect(review.status).toBe(200);
    expect(review.body.json.status).toBe('ready');
  });

  it('answers 404 for a deleted task and 412 when the existing task of a duplicate was deleted', async () => {
    const client = openTaskApi('6a1d2c3b-4e5f-4a6b-8c7d-9e0f1a2b3c4d').set('X-CSRF-Token', 'orpc');
    const create = await client
      .post('/rpc/tasks/create')
      .send({ json: { title: 'Phone the dentist', status: 'inbox' } });
    const deletedId = '0b9f3c55-1c7e-4d8a-9f61-2a4e8b7c6d5e';

    const missingTask = await client
      .post('/rpc/tasks/review')
      .send({ json: { id: deletedId, review: { action: 'accept' } } });
    const missingTarget = await client.post('/rpc/tasks/review').send({
      json: {
        id: create.body.json.id,
        review: { action: 'markDuplicate', duplicateOfTaskId: deletedId },
      },
    });
    const get = await client.post('/rpc/tasks/get').send({ json: { id: create.body.json.id } });

    expect([missingTask.status, missingTarget.status]).toEqual([404, 412]);
    expect(get.body.json.status).toBe('inbox');
  });

  it('refuses to mark a task as a duplicate of itself', async () => {
    const client = openTaskApi('6a1d2c3b-4e5f-4a6b-8c7d-9e0f1a2b3c4d').set('X-CSRF-Token', 'orpc');
    const create = await client
      .post('/rpc/tasks/create')
      .send({ json: { title: 'Phone the dentist', status: 'inbox' } });
    const { id } = create.body.json;

    const review = await client
      .post('/rpc/tasks/review')
      .send({ json: { id, review: { action: 'markDuplicate', duplicateOfTaskId: id } } });

    expect(review.status).toBe(400);
  });

  it('answers 409 and keeps the task in the Inbox when the existing task is Done or Canceled', async () => {
    const client = openTaskApi('6a1d2c3b-4e5f-4a6b-8c7d-9e0f1a2b3c4d').set('X-CSRF-Token', 'orpc');
    const done = await client
      .post('/rpc/tasks/create')
      .send({ json: { title: 'Call the dentist', status: 'ready' } });
    const canceled = await client
      .post('/rpc/tasks/create')
      .send({ json: { title: 'Book the dentist', status: 'inbox' } });
    await client.post('/rpc/tasks/complete').send({ json: { id: done.body.json.id } });
    await client
      .post('/rpc/tasks/review')
      .send({ json: { id: canceled.body.json.id, review: { action: 'decline' } } });
    const create = await client
      .post('/rpc/tasks/create')
      .send({ json: { title: 'Phone the dentist', status: 'inbox' } });
    const id = create.body.json.id;

    const ontoDone = await client.post('/rpc/tasks/review').send({
      json: { id, review: { action: 'markDuplicate', duplicateOfTaskId: done.body.json.id } },
    });
    const ontoCanceled = await client.post('/rpc/tasks/review').send({
      json: { id, review: { action: 'markDuplicate', duplicateOfTaskId: canceled.body.json.id } },
    });
    const get = await client.post('/rpc/tasks/get').send({ json: { id } });

    expect([ontoDone.status, ontoCanceled.status]).toEqual([409, 409]);
    expect(ontoDone.body.json.message).toBe('The existing task is Done or Canceled.');
    expect(get.body.json.status).toBe('inbox');
    expect(get.body.json.duplicateOf).toBeUndefined();
  });
});
