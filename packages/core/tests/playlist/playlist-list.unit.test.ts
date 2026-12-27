import { describe, expect, it } from 'vitest';

import {
  toActivePlaylists,
  toArchivedPlaylists,
  toFoundPlaylists,
} from '../../src/playlist/playlist';
import { toTestPlaylist } from '../_fixtures/playlist/test-playlist';

describe('lists of playlists', () => {
  it('sorts the active playlists by name, and leaves out the archived ones', () => {
    const playlists = [
      toTestPlaylist('Kitchen', []),
      { ...toTestPlaylist('Gym', []), isArchived: true },
      toTestPlaylist('calm mornings', []),
      toTestPlaylist('Focus', []),
    ];

    const active = toActivePlaylists(playlists);

    expect(active.map(playlist => playlist.name)).toEqual(['calm mornings', 'Focus', 'Kitchen']);
  });

  it('puts the older one of two playlists with the same name first', () => {
    const newer = { ...toTestPlaylist('Kitchen', []), createdAt: '2026-12-27T09:00:00.000Z' };
    const older = { ...toTestPlaylist('Kitchen', []), createdAt: '2026-12-26T09:00:00.000Z' };

    expect(toActivePlaylists([newer, older])).toEqual([older, newer]);
  });

  it('sorts the archived playlists by name', () => {
    const kitchen = { ...toTestPlaylist('Kitchen', []), isArchived: true };
    const focus = { ...toTestPlaylist('Focus', []), isArchived: true };

    expect(toArchivedPlaylists([kitchen, toTestPlaylist('Gym', []), focus])).toEqual([
      focus,
      kitchen,
    ]);
  });

  it('finds text anywhere in the name, in any case', () => {
    const calmMornings = toTestPlaylist('Calm mornings', []);
    const kitchen = toTestPlaylist('Kitchen', []);

    expect(toFoundPlaylists([calmMornings, kitchen], ' MORN ')).toEqual([calmMornings]);
  });
});
