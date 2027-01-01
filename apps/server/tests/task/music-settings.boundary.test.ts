import { describe, expect, it } from 'vitest';

import { signUpAgent } from '../_fixtures/authentication/authentication-app';
import { createDatabaseAppContainer } from '../_fixtures/test-app.container';

const nothing = { added: [], changed: [], deletedIds: [] };

const sundaySocks = {
  title: 'Sunday Socks',
  artist: 'Lumen Trio',
  album: 'Daylight',
  lengthInSeconds: 178.4,
  fileName: 'sunday-socks.mp3',
};

describe('music settings with PostgreSQL', () => {
  it('keeps the track of a step after a save of another field and a Done step', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const client = await signUpAgent(app, '203.0.113.231');
    const created = await client.post('/api/tasks').send({ title: 'Write report' });
    const path = `/api/tasks/${created.body.id}`;
    const stepId = created.body.steps[0].id;
    const changed = [{ id: stepId, music: { type: 'track', track: sundaySocks } }];

    await client
      .patch(path)
      .send({ stepChanges: { groups: nothing, steps: { ...nothing, changed } } });
    await client.patch(path).send({ title: 'Write the report' });
    await client.post(`${path}/steps/${stepId}/done`).send({ timeSpentSeconds: 60 });
    const saved = await client.get(path);

    expect(created.body.steps[0]).not.toHaveProperty('music');
    expect(saved.body).toMatchObject({
      title: 'Write the report',
      steps: [{ status: 'done', music: { type: 'track', track: sundaySocks } }],
    });
  });

  it('sets a Done task back to Ready when its step has a track', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const client = await signUpAgent(app, '203.0.113.237');
    const created = await client.post('/api/tasks').send({ title: 'Write report' });
    const path = `/api/tasks/${created.body.id}`;
    const stepId = created.body.steps[0].id;
    const changed = [{ id: stepId, music: { type: 'track', track: sundaySocks } }];
    await client
      .patch(path)
      .send({ stepChanges: { groups: nothing, steps: { ...nothing, changed } } });
    await client.post(`${path}/steps/${stepId}/done`).send({ timeSpentSeconds: 60 });

    const reopened = await client.patch(path).send({ status: 'ready' });

    expect(reopened.status).toBe(200);
    expect(reopened.body.task).toMatchObject({
      status: 'ready',
      steps: [{ music: { type: 'track', track: sundaySocks } }],
    });
  });

  it('keeps a track without a title', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const client = await signUpAgent(app, '203.0.113.236');
    const created = await client.post('/api/tasks').send({ title: 'Write report' });
    const path = `/api/tasks/${created.body.id}`;
    const music = { type: 'track', track: { ...sundaySocks, title: null } };
    const changed = [{ id: created.body.steps[0].id, music }];

    await client
      .patch(path)
      .send({ stepChanges: { groups: nothing, steps: { ...nothing, changed } } });
    await client.patch(path).send({ title: 'Write the report' });
    const saved = await client.get(path);

    expect(saved.body.steps).toMatchObject([{ music }]);
  });

  it('saves a playlist and then no music on a step, and removes the setting again', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const client = await signUpAgent(app, '203.0.113.232');
    const kitchen = await client.post('/api/playlists').send({ name: 'Kitchen' });
    const created = await client.post('/api/tasks').send({ title: 'Cook dinner' });
    const path = `/api/tasks/${created.body.id}`;
    const stepId = created.body.steps[0].id;
    const read = [];

    for (const music of [
      { type: 'playlist', playlistId: kitchen.body.id },
      { type: 'silence' },
      { type: 'alreadyPlaying' },
    ]) {
      const changed = [{ id: stepId, music }];
      await client
        .patch(path)
        .send({ stepChanges: { groups: nothing, steps: { ...nothing, changed } } });
      const saved = await client.get(path);
      read.push(saved.body.steps[0].music);
    }

    expect(read).toEqual([
      { type: 'playlist', playlistId: kitchen.body.id },
      { type: 'silence' },
      undefined,
    ]);
  });

  it('keeps the playlist of a routine after a rename', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const client = await signUpAgent(app, '203.0.113.233');
    const kitchen = await client.post('/api/playlists').send({ name: 'Kitchen' });
    const created = await client.post('/api/routines').send({ name: 'Morning' });
    const path = `/api/routines/${created.body.id}`;
    const music = { type: 'playlist', playlistId: kitchen.body.id };

    await client.patch(path).send({ music });
    await client.patch(path).send({ name: 'Morning routine' });
    const saved = await client.get(path);

    expect(created.body).not.toHaveProperty('music');
    expect(saved.body).toMatchObject({ name: 'Morning routine', music });
  });

  it('refuses a playlist of another user on a step and on a routine', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const other = await signUpAgent(app, '203.0.113.234');
    const client = await signUpAgent(app, '203.0.113.235');
    const foreign = await other.post('/api/playlists').send({ name: 'Kitchen' });
    const task = await client.post('/api/tasks').send({ title: 'Cook dinner' });
    const routine = await client.post('/api/routines').send({ name: 'Evening' });
    const music = { type: 'playlist', playlistId: foreign.body.id };
    const changed = [{ id: task.body.steps[0].id, music }];

    const step = await client
      .patch(`/api/tasks/${task.body.id}`)
      .send({ stepChanges: { groups: nothing, steps: { ...nothing, changed } } });
    const saved = await client.patch(`/api/routines/${routine.body.id}`).send({ music });

    expect([step.status, saved.status]).toEqual([400, 400]);
  });
});
