import { describe, expect, it } from 'vitest';

import { createTaskThroughApi, openTaskApi } from '../_fixtures/task/task-api';

const userId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
const whistleId = 'c1b2c3d4-0000-4000-8000-000000000001';

describe('own sound API', () => {
  it('trims the name of a new sound, adds it once, and refuses a name without text', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');
    const json = { name: ' Whistle ', operationId: whistleId };

    const created = await client.post('/rpc/ownSounds/create').send({ json });
    const again = await client.post('/rpc/ownSounds/create').send({ json });
    const blank = await client
      .post('/rpc/ownSounds/create')
      .send({ json: { ...json, name: '  ' } });
    const copy = await client.post('/rpc/deviceSync/readCopy').send({ json: {} });

    expect([created.status, again.status, blank.status]).toEqual([200, 200, 400]);
    expect(copy.body.json.ownSounds).toEqual([
      { id: whistleId, createdAt: expect.any(String), name: 'Whistle' },
    ]);
  });

  it('refuses a new name for a sound that another device removed, and removes it twice without an error', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');
    const json = { name: 'Whistle', operationId: whistleId };
    await client.post('/rpc/ownSounds/create').send({ json });

    const removed = await client.post('/rpc/ownSounds/delete').send({ json: { id: whistleId } });
    const removedAgain = await client
      .post('/rpc/ownSounds/delete')
      .send({ json: { id: whistleId } });
    const renamed = await client
      .post('/rpc/ownSounds/rename')
      .send({ json: { id: whistleId, name: 'Loud whistle' } });

    expect([removed.status, removedAgain.status, renamed.status]).toEqual([200, 200, 404]);
  });
});

describe('the sounds of a step through the API', () => {
  it('leaves out a sound that was removed on another device, and saves the other new sound', async () => {
    const { client, task } = await createTaskThroughApi(userId, 'Plank');
    const [step] = task.steps;
    const magic = {
      id: 'c1b2c3d4-0000-4000-8000-000000000011',
      type: 'builtInSound',
      name: 'magic',
    };
    const removed = {
      id: 'c1b2c3d4-0000-4000-8000-000000000012',
      type: 'ownSound',
      ownSoundId: whistleId,
    };
    const startSoundChanges = { added: [magic, removed], deletedIds: [] };

    const saved = await client.post('/rpc/tasks/update').send({
      json: {
        id: task.id,
        editEventId: null,
        stepChanges: {
          groups: { added: [], changed: [], deletedIds: [] },
          steps: { added: [], changed: [{ id: step.id, startSoundChanges }], deletedIds: [] },
        },
      },
    });

    expect(saved.status).toBe(200);
    expect(saved.body.json.task.steps[0].startSounds).toEqual([
      { id: step.id, type: 'announcement' },
      magic,
    ]);
  });

  it('refuses a list with two announcements', async () => {
    const { client, task } = await createTaskThroughApi(userId, 'Plank');
    const [step] = task.steps;
    const startSounds = [
      { id: step.id, type: 'announcement' },
      { id: 'c1b2c3d4-0000-4000-8000-000000000013', type: 'announcement' },
    ];
    const added = [{ title: 'Rest', estimateSeconds: 60, position: 1, startSounds }];

    const saved = await client.post('/rpc/tasks/update').send({
      json: {
        id: task.id,
        editEventId: null,
        stepChanges: {
          groups: { added: [], changed: [], deletedIds: [] },
          steps: { added, changed: [], deletedIds: [] },
        },
      },
    });

    expect(saved.status).toBe(400);
  });
});
