import { describe, expect, it, vi } from 'vitest';
import { createActor, waitFor } from 'xstate';

import { createPlaylistScreenMachine } from '../../src/playlist-screen/playlist-screen';
import { toTestPlaylist } from '../_fixtures/playlist/test-playlist';

describe('Playlists page refresh', () => {
  it('keeps the shown playlists while it loads them again, and then shows the new one', async () => {
    const focus = toTestPlaylist('Focus', []);
    const kitchen = toTestPlaylist('Kitchen', []);
    const listPlaylists = vi
      .fn()
      .mockResolvedValueOnce([focus])
      .mockResolvedValueOnce([focus, kitchen]);
    const actor = createActor(createPlaylistScreenMachine({ listPlaylists })).start();
    await waitFor(actor, snapshot => snapshot.value === 'ready');

    actor.send({ type: 'refreshed' });
    const during = actor.getSnapshot();
    await waitFor(actor, snapshot => snapshot.value === 'ready');

    expect(during.value).toBe('refreshing');
    expect(during.context.playlists).toEqual([focus]);
    expect(actor.getSnapshot().context.playlists).toEqual([focus, kitchen]);
    actor.stop();
  });

  it('says that the load failed when a refresh fails, and loads again after "Try again"', async () => {
    const focus = toTestPlaylist('Focus', []);
    const listPlaylists = vi
      .fn()
      .mockResolvedValueOnce([focus])
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce([focus]);
    const actor = createActor(createPlaylistScreenMachine({ listPlaylists })).start();
    await waitFor(actor, snapshot => snapshot.value === 'ready');

    actor.send({ type: 'refreshed' });
    await waitFor(actor, snapshot => snapshot.value === 'loadFailed');
    actor.send({ type: 'refreshed' });
    await waitFor(actor, snapshot => snapshot.value === 'ready');

    expect(actor.getSnapshot().context.playlists).toEqual([focus]);
    actor.stop();
  });
});
