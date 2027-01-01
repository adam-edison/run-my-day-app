import { describe, expect, it } from 'vitest';

import { signUpAgent } from '../_fixtures/authentication/authentication-app';
import { createDatabaseAppContainer } from '../_fixtures/test-app.container';

const whistleId = 'c1b2c3d4-0000-4000-8000-000000000001';
const magicItemId = 'c1b2c3d4-0000-4000-8000-000000000011';
const whistleItemId = 'c1b2c3d4-0000-4000-8000-000000000012';
const trackItemId = 'c1b2c3d4-0000-4000-8000-000000000013';
const vibrationItemId = 'c1b2c3d4-0000-4000-8000-000000000014';

describe('your own sounds and the sounds of a step with PostgreSQL', () => {
  it('saves the list of a step with each kind of sound in its order, and reads the same list back', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const client = await signUpAgent(app, '203.0.113.220');
    await client.post('/api/own-sounds').send({ name: 'Whistle', operationId: whistleId });
    const created = await client.post('/api/tasks').send({ title: 'Plank' });
    const path = '/api/tasks/' + created.body.id;
    const stepId = created.body.steps[0].id;
    const track = {
      title: 'Door Chime',
      artist: null,
      album: null,
      lengthInSeconds: 12.5,
      fileName: 'door-chime.mp3',
    };
    const sounds = [
      { id: whistleItemId, type: 'ownSound', ownSoundId: whistleId },
      { id: stepId, type: 'announcement' },
      { id: trackItemId, type: 'track', track },
      { id: magicItemId, type: 'builtInSound', name: 'magic' },
      { id: vibrationItemId, type: 'vibration' },
    ];
    const added = sounds.filter(({ type }) => type !== 'announcement');
    const order = { ids: sounds.map(({ id }) => id), isReordered: true };
    const startSoundChanges = { added, deletedIds: [], order };

    const saved = await client.patch(path).send({
      editEventId: null,
      stepChanges: {
        groups: { added: [], changed: [], deletedIds: [] },
        steps: { added: [], changed: [{ id: stepId, startSoundChanges }], deletedIds: [] },
      },
    });
    const read = await client.get(path);

    expect(created.body.steps[0].startSounds).toEqual([{ id: stepId, type: 'announcement' }]);
    expect(saved.status).toBe(200);
    expect(read.body.steps[0].startSounds).toEqual(sounds);
  });

  it('removes a deleted sound also from the step that plays it, and keeps the rest of its list', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const client = await signUpAgent(app, '203.0.113.221');
    const bellId = 'c1b2c3d4-0000-4000-8000-000000000021';
    const bellItemId = 'c1b2c3d4-0000-4000-8000-000000000022';
    await client.post('/api/own-sounds').send({ name: 'Bell', operationId: bellId });
    const created = await client.post('/api/tasks').send({ title: 'Plank' });
    const path = '/api/tasks/' + created.body.id;
    const stepId = created.body.steps[0].id;
    const added = [{ id: bellItemId, type: 'ownSound', ownSoundId: bellId }];
    await client.patch(path).send({
      editEventId: null,
      stepChanges: {
        groups: { added: [], changed: [], deletedIds: [] },
        steps: {
          added: [],
          changed: [{ id: stepId, startSoundChanges: { added, deletedIds: [] } }],
          deletedIds: [],
        },
      },
    });

    const before = await client.get(path);
    await client.patch('/api/own-sounds/' + bellId).send({ name: 'Loud bell' });
    const copy = await client.get('/api/device-sync/copy');
    const deleted = await client.delete('/api/own-sounds/' + bellId);
    const after = await client.get(path);

    expect(before.body.steps[0].startSounds).toEqual([
      { id: stepId, type: 'announcement' },
      ...added,
    ]);
    expect(copy.body.ownSounds).toEqual([
      { id: bellId, createdAt: expect.any(String), name: 'Loud bell' },
    ]);
    expect(deleted.status).toBe(200);
    expect(after.body.steps[0].startSounds).toEqual([{ id: stepId, type: 'announcement' }]);
  });
});
