import { describe, expect, it } from 'vitest';

import { signUpAgent } from '../_fixtures/authentication/authentication-app';
import { createDatabaseAppContainer } from '../_fixtures/test-app.container';

const secondCup = {
  title: 'Second Cup',
  artist: 'Lumen Trio',
  album: 'Daylight',
  lengthInSeconds: 206.4,
  fileName: 'second-cup.mp3',
};

const untagged = {
  title: null,
  artist: null,
  album: null,
  lengthInSeconds: 12,
  fileName: 'door-chime.mp3',
};

describe('plays of tracks with PostgreSQL', () => {
  it('adds up the plays of two devices for one track, and gives the time of the latest', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const client = await signUpAgent(app, '203.0.113.190');
    const late = {
      id: 'd1b2c3d4-0000-4000-8000-000000000001',
      playedAt: '2026-12-28T20:00:00.000Z',
      track: secondCup,
    };
    const early = {
      id: 'd1b2c3d4-0000-4000-8000-000000000002',
      playedAt: '2026-12-28T08:00:00.000Z',
      track: secondCup,
    };

    const recorded = await client.post('/api/track-plays').send(late);
    await client.post('/api/track-plays').send(early);
    const copy = await client
      .post('/rpc/deviceSync/readCopy')
      .set('X-CSRF-Token', 'orpc')
      .send({ json: {} });

    expect(recorded.status).toBe(200);
    expect(copy.body.json.playedTracks).toEqual([
      { track: secondCup, playCount: 2, lastPlayedAt: '2026-12-28T20:00:00.000Z' },
    ]);
  });

  it('counts a play once when the device sends it twice', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const client = await signUpAgent(app, '203.0.113.191');
    const play = {
      id: 'd1b2c3d4-0000-4000-8000-000000000011',
      playedAt: '2026-12-28T20:00:00.000Z',
      track: untagged,
    };

    await client.post('/api/track-plays').send(play);
    const second = await client.post('/api/track-plays').send(play);
    const copy = await client
      .post('/rpc/deviceSync/readCopy')
      .set('X-CSRF-Token', 'orpc')
      .send({ json: {} });

    expect(second.status).toBe(200);
    expect(copy.body.json.playedTracks).toEqual([
      { track: untagged, playCount: 1, lastPlayedAt: '2026-12-28T20:00:00.000Z' },
    ]);
  });

  it('counts a play of a track that is in a playlist, and leaves the playlist as it is', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const client = await signUpAgent(app, '203.0.113.192');
    const create = await client.post('/api/playlists').send({ name: 'Kitchen' });
    const entry = { id: 'd1b2c3d4-0000-4000-8000-000000000021', track: secondCup };
    const path = '/api/playlists/' + create.body.id;
    await client.patch(path).send({ entryChanges: { added: [entry], deletedIds: [] } });

    await client.post('/api/track-plays').send({
      id: 'd1b2c3d4-0000-4000-8000-000000000022',
      playedAt: '2026-12-28T20:00:00.000Z',
      track: secondCup,
    });
    const copy = await client
      .post('/rpc/deviceSync/readCopy')
      .set('X-CSRF-Token', 'orpc')
      .send({ json: {} });

    expect(copy.body.json.playlists[0].entries).toEqual([entry]);
    expect(copy.body.json.playedTracks).toMatchObject([{ track: secondCup, playCount: 1 }]);
  });

  it('shows no plays of another user', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const client = await signUpAgent(app, '203.0.113.193');
    const stranger = await signUpAgent(app, '203.0.113.194');

    await client.post('/api/track-plays').send({
      id: 'd1b2c3d4-0000-4000-8000-000000000031',
      playedAt: '2026-12-28T20:00:00.000Z',
      track: secondCup,
    });
    const copy = await stranger
      .post('/rpc/deviceSync/readCopy')
      .set('X-CSRF-Token', 'orpc')
      .send({ json: {} });

    expect(copy.body.json.playedTracks).toEqual([]);
  });

  it.each([
    ['a time that is no time', { playedAt: 'yesterday', track: secondCup }, '203.0.113.195'],
    [
      'a track with no file name',
      { playedAt: '2026-12-28T20:00:00.000Z', track: { ...secondCup, fileName: '' } },
      '203.0.113.196',
    ],
  ])('refuses a play with %s', async (_name, fields, address) => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const client = await signUpAgent(app, address);

    const refused = await client
      .post('/api/track-plays')
      .send({ id: 'd1b2c3d4-0000-4000-8000-000000000041', ...fields });

    expect(refused.status).toBe(400);
  });

  it('adds nothing about music to the History', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const client = await signUpAgent(app, '203.0.113.197');
    const play = {
      id: 'd1b2c3d4-0000-4000-8000-000000000071',
      playedAt: '2026-12-28T20:00:00.000Z',
      track: secondCup,
    };
    const emptyHistory = await client
      .post('/rpc/activityLog/list')
      .set('X-CSRF-Token', 'orpc')
      .send({ json: {} });

    const recorded = await client.post('/api/track-plays').send(play);
    const history = await client
      .post('/rpc/activityLog/list')
      .set('X-CSRF-Token', 'orpc')
      .send({ json: {} });

    expect(recorded.status).toBe(200);
    expect(history.status).toBe(200);
    expect(history.body).toEqual(emptyHistory.body);
  });
});
