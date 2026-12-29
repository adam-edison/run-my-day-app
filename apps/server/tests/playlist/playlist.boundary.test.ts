import { describe, expect, it } from 'vitest';

import { signUpAgent } from '../_fixtures/authentication/authentication-app';
import { createDatabaseAppContainer } from '../_fixtures/test-app.container';
import { TestTrackRepository } from '../_repositories/test-track.repository';
import { createOwnerDatabaseClient } from '../_fixtures/database/test-database';

const sundaySocks = {
  title: 'Sunday Socks',
  artist: 'Lumen Trio',
  album: 'Daylight',
  lengthInSeconds: 178.4,
  fileName: 'sunday-socks.mp3',
};

const untagged = {
  title: null,
  artist: null,
  album: null,
  lengthInSeconds: 206,
  fileName: 'track-02.mp3',
};

describe('playlists with PostgreSQL', () => {
  it('saves two tracks, reorders them, and reads the new order and every value back', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const client = await signUpAgent(app, '203.0.113.180');
    const create = await client.post('/api/playlists').send({ name: 'Kitchen' });
    const path = '/api/playlists/' + create.body.id;
    const first = { id: 'a1b2c3d4-0000-4000-8000-000000000001', track: sundaySocks };
    const second = { id: 'a1b2c3d4-0000-4000-8000-000000000002', track: untagged };

    await client.patch(path).send({ entryChanges: { added: [first, second], deletedIds: [] } });
    const reordered = await client.patch(path).send({
      entryChanges: {
        added: [],
        deletedIds: [],
        order: { ids: [second.id, first.id], isReordered: true },
      },
    });
    const list = await client.get('/api/playlists');

    expect(reordered.status).toBe(200);
    expect(list.body).toEqual([
      {
        id: create.body.id,
        createdAt: create.body.createdAt,
        name: 'Kitchen',
        isArchived: false,
        order: 'inOrder',
        entries: [second, first],
      },
    ]);
  });

  it('saves the order shuffle with the playlist, and reads it back after a rename', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const client = await signUpAgent(app, '203.0.113.187');
    const create = await client.post('/api/playlists').send({ name: 'Kitchen' });
    const path = '/api/playlists/' + create.body.id;

    await client.patch(path).send({ order: 'shuffle' });
    await client.patch(path).send({ name: 'Cooking' });
    const get = await client.get(path);

    expect(create.body.order).toBe('inOrder');
    expect(get.body).toMatchObject({ name: 'Cooking', order: 'shuffle' });
  });

  it('stores one track for two places with the same five values, and another one for a new length', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const client = await signUpAgent(app, '203.0.113.181');
    const create = await client.post('/api/playlists').send({ name: 'Kitchen' });
    const path = '/api/playlists/' + create.body.id;
    const added = [
      { id: 'a1b2c3d4-0000-4000-8000-000000000011', track: untagged },
      { id: 'a1b2c3d4-0000-4000-8000-000000000012', track: untagged },
      {
        id: 'a1b2c3d4-0000-4000-8000-000000000013',
        track: { ...untagged, lengthInSeconds: 207 },
      },
    ];

    await client.patch(path).send({ entryChanges: { added, deletedIds: [] } });
    const get = await client.get(path);
    const tracks = new TestTrackRepository({ databaseClient: createOwnerDatabaseClient() });
    const lengths = await tracks.findLengthsInPlaylist(create.body.id);

    expect(get.body.entries).toEqual(added);
    expect(lengths).toEqual([206, 207]);
  });

  it('refuses to read, change, archive, or restore the playlist of another user', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const owner = await signUpAgent(app, '203.0.113.182');
    const other = await signUpAgent(app, '203.0.113.183');
    const create = await owner.post('/api/playlists').send({ name: 'Kitchen' });
    const path = '/api/playlists/' + create.body.id;

    const get = await other.get(path);
    const update = await other.patch(path).send({ name: 'Taken over', order: 'shuffle' });
    const archive = await other.post(path + '/archive').send({});
    const restore = await other.post(path + '/restore').send({});
    const otherList = await other.get('/api/playlists');
    const ownerGet = await owner.get(path);

    expect([get.status, update.status, archive.status, restore.status]).toEqual([
      404, 404, 404, 404,
    ]);
    expect(otherList.body).toEqual([]);
    expect(ownerGet.body).toEqual(create.body);
  });

  it('keeps both tracks when two devices add one at the same time', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const client = await signUpAgent(app, '203.0.113.184');
    const create = await client.post('/api/playlists').send({ name: 'Kitchen' });
    const path = '/api/playlists/' + create.body.id;
    const first = { id: 'a1b2c3d4-0000-4000-8000-000000000021', track: sundaySocks };
    const second = { id: 'a1b2c3d4-0000-4000-8000-000000000022', track: untagged };

    await Promise.all(
      [first, second].map(entry =>
        client.patch(path).send({ entryChanges: { added: [entry], deletedIds: [] } })
      )
    );
    const get = await client.get(path);

    expect(get.body.entries).toHaveLength(2);
    expect(get.body.entries).toEqual(expect.arrayContaining([first, second]));
  });

  it('adds a track with a new ID when another playlist has its ID already', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const client = await signUpAgent(app, '203.0.113.185');
    const kitchen = await client.post('/api/playlists').send({ name: 'Kitchen' });
    const gym = await client.post('/api/playlists').send({ name: 'Gym' });
    const entry = { id: 'a1b2c3d4-0000-4000-8000-000000000031', track: sundaySocks };
    const entryChanges = { added: [entry], deletedIds: [] };
    await client.patch('/api/playlists/' + kitchen.body.id).send({ entryChanges });

    const update = await client.patch('/api/playlists/' + gym.body.id).send({ entryChanges });
    const kitchenAfter = await client.get('/api/playlists/' + kitchen.body.id);

    expect(update.body.entries).toHaveLength(1);
    expect(update.body.entries[0].track).toEqual(sundaySocks);
    expect(update.body.entries[0].id).not.toBe(entry.id);
    expect(kitchenAfter.body.entries).toEqual([entry]);
  });

  it('saves 12,000 different tracks in one playlist, and reads them back in order', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const client = await signUpAgent(app, '203.0.113.186');
    const create = await client.post('/api/playlists').send({ name: 'Everything' });
    const added = Array.from({ length: 12_000 }, (_, index) => ({
      id: crypto.randomUUID(),
      track: { ...untagged, fileName: `${index + 1}.mp3` },
    }));

    const update = await client
      .patch('/api/playlists/' + create.body.id)
      .send({ entryChanges: { added, deletedIds: [] } });

    expect(update.status).toBe(200);
    expect(update.body.entries).toEqual(added);
  }, 20_000);
});
