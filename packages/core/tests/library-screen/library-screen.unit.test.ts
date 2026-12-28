import { describe, expect, it, vi } from 'vitest';
import { createActor, waitFor } from 'xstate';

import { createLibraryScreenMachine } from '../../src/library-screen/library-screen.machine';
import type { CatalogTrack } from '../../src/music-library/music-library.domain';
import { toCatalogTrack } from '../_fixtures/library-screen/library-tracks';

describe('library screen', () => {
  it('returns from page 3 to page 1 after a search', async () => {
    const machine = createLibraryScreenMachine({
      catalog: { listTracks: async () => [toCatalogTrack('song.mp3')] },
      dayAndTimeApi: { listDayAndTimeHistory: async () => [] },
    });
    const actor = createActor(machine).start();
    await waitFor(actor, snapshot => snapshot.matches('ready'));

    actor.send({ type: 'pageChosen', pageNumber: 3 });
    const chosenPage = actor.getSnapshot().context.pageNumber;
    actor.send({ type: 'searched', search: 'jazz' });

    expect([chosenPage, actor.getSnapshot().context.pageNumber]).toEqual([3, 1]);
  });

  it('opens with no sort, and has no filter, no sort, and page 1 after both are cleared', async () => {
    const machine = createLibraryScreenMachine({
      catalog: { listTracks: async () => [toCatalogTrack('song.mp3')] },
      dayAndTimeApi: { listDayAndTimeHistory: async () => [] },
    });
    const actor = createActor(machine).start();
    await waitFor(actor, snapshot => snapshot.matches('ready'));
    const openingSorts = actor.getSnapshot().context.sorts;

    actor.send({ type: 'searched', search: 'song' });
    actor.send({ type: 'filterEdited', edit: { type: 'conditionAdded', groupPath: [] } });
    actor.send({ type: 'sortsEdited', edit: { type: 'sortAdded', property: 'artist' } });
    actor.send({ type: 'pageChosen', pageNumber: 2 });
    actor.send({ type: 'queryCleared' });

    expect(openingSorts).toEqual([]);
    expect(actor.getSnapshot().context).toMatchObject({
      search: 'song',
      filter: { type: 'group', match: 'all', conditions: [] },
      sorts: [],
      pageNumber: 1,
    });
  });

  it('keeps the filter, the sort, and the page of the tracks while it lists and searches the artists', async () => {
    const machine = createLibraryScreenMachine({
      catalog: { listTracks: async () => [toCatalogTrack('song.mp3')] },
      dayAndTimeApi: { listDayAndTimeHistory: async () => [] },
    });
    const actor = createActor(machine).start();
    await waitFor(actor, snapshot => snapshot.matches('ready'));
    const openingList = actor.getSnapshot().context.list;
    actor.send({ type: 'filterEdited', edit: { type: 'conditionAdded', groupPath: [] } });
    actor.send({ type: 'sortsEdited', edit: { type: 'sortAdded', property: 'artist' } });
    actor.send({ type: 'pageChosen', pageNumber: 2 });
    const { filter, sorts } = actor.getSnapshot().context;

    actor.send({ type: 'listChosen', list: 'artist' });
    actor.send({ type: 'searched', search: 'lin' });
    actor.send({ type: 'searched', search: '' });

    expect(openingList).toBe('track');
    expect([filter.conditions.length, sorts.length]).toEqual([1, 1]);
    expect(actor.getSnapshot().context).toMatchObject({
      list: 'artist',
      filter,
      sorts,
      pageNumber: 2,
    });
  });

  it('keeps the listed track while it loads the tracks again', async () => {
    const pendingLoads: ((tracks: CatalogTrack[]) => void)[] = [];
    const listTracks = vi
      .fn<() => Promise<CatalogTrack[]>>()
      .mockResolvedValueOnce([toCatalogTrack('first.mp3')])
      .mockReturnValueOnce(new Promise(resolve => pendingLoads.push(resolve)));
    const machine = createLibraryScreenMachine({
      catalog: { listTracks },
      dayAndTimeApi: { listDayAndTimeHistory: async () => [] },
    });
    const actor = createActor(machine).start();
    await waitFor(actor, snapshot => snapshot.matches('ready'));

    actor.send({ type: 'refreshed' });
    const during = actor.getSnapshot().context.tracks.map(track => track.path);
    pendingLoads[0]?.([toCatalogTrack('second.mp3')]);
    const after = await waitFor(actor, snapshot => snapshot.matches('ready'));

    expect(during).toEqual(['first.mp3']);
    expect(after.context.tracks.map(track => track.path)).toEqual(['second.mp3']);
  });

  it('loads the tracks after a failed load is tried again', async () => {
    const listTracks = vi
      .fn<() => Promise<CatalogTrack[]>>()
      .mockRejectedValueOnce(new Error('The database is closed'))
      .mockResolvedValueOnce([toCatalogTrack('a.mp3')]);
    const machine = createLibraryScreenMachine({
      catalog: { listTracks },
      dayAndTimeApi: { listDayAndTimeHistory: async () => [] },
    });
    const actor = createActor(machine).start();
    await waitFor(actor, snapshot => snapshot.matches('loadFailed'));

    actor.send({ type: 'refreshed' });
    const ready = await waitFor(actor, snapshot => snapshot.matches('ready'));

    expect(ready.context.tracks.map(track => track.path)).toEqual(['a.mp3']);
  });
});
