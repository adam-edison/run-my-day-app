import { describe, expect, it } from 'vitest';

import { openTaskApi } from '../_fixtures/task/task-api';

const userId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c41';
const nothing = { added: [], changed: [], deletedIds: [] };

describe('music settings API', () => {
  it('records the name of the new playlist of a step in the activity log', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');
    const kitchen = await client.post('/rpc/playlists/create').send({ json: { name: 'Kitchen' } });
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Cook dinner' } });
    const { id, steps } = create.body.json;
    const music = { type: 'playlist', playlistId: kitchen.body.json.id };
    const changed = [{ id: steps[0].id, music }];

    await client
      .post('/rpc/tasks/update')
      .send({ json: { id, stepChanges: { groups: nothing, steps: { ...nothing, changed } } } });
    const list = await client.post('/rpc/activityLog/list').send({ json: {} });

    expect(list.body.json.slice(1)).toEqual([
      expect.objectContaining({
        itemType: 'step',
        itemId: steps[0].id,
        eventType: 'edited',
        changes: {
          music: { old: { type: 'alreadyPlaying' }, new: { type: 'playlist', name: 'Kitchen' } },
        },
      }),
    ]);
  });

  it('refuses a track as the music of a routine, and an unknown playlist', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/routines/create').send({ json: { name: 'Evening' } });
    const { id } = create.body.json;
    const track = {
      title: 'Sunday Socks',
      artist: null,
      album: null,
      lengthInSeconds: 178,
      fileName: 'sunday-socks.mp3',
    };

    const withTrack = await client
      .post('/rpc/routines/update')
      .send({ json: { id, music: { type: 'track', track } } });
    const withUnknownPlaylist = await client.post('/rpc/routines/update').send({
      json: {
        id,
        music: { type: 'playlist', playlistId: 'a1b2c3d4-0000-4000-8000-000000000009' },
      },
    });

    expect([withTrack.status, withUnknownPlaylist.status]).toEqual([400, 400]);
    expect(withUnknownPlaylist.body.json.message).toBe(
      'The music names a playlist that does not exist.'
    );
  });
});
