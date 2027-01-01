import { describe, expect, it } from 'vitest';

import { toRoutineMusicChoices, toStepMusicChoices } from '../../src/run-music/run-music';
import { toCatalogTrack } from '../_fixtures/library-screen/library-tracks';
import { toTestPlaylist, toTestTrack } from '../_fixtures/playlist/test-playlist';

describe('the music that you can choose', () => {
  it('lists the two fixed choices and the active playlists by name for a routine', () => {
    const kitchen = toTestPlaylist('Kitchen', [toTestTrack('Green Hour')]);
    const focus = toTestPlaylist('Focus', [toTestTrack('Tide'), toTestTrack('Dawn')]);
    const old = { ...toTestPlaylist('Old', []), isArchived: true };

    const items = toRoutineMusicChoices({
      music: undefined,
      playlists: [kitchen, focus, old],
      search: '',
    });

    expect(items).toMatchObject([
      { name: 'What is already playing', isChosen: true, isStriped: false },
      { name: 'No music', isChosen: false, isStriped: true },
      { type: 'heading', name: 'Playlists' },
      { name: 'Focus', detail: '2 tracks', isChosen: false, isStriped: false },
      { name: 'Kitchen', detail: '1 track', isChosen: false, isStriped: true },
    ]);
  });

  it('also lists the tracks for a step, with a mark at the chosen track', () => {
    const track = {
      title: 'Green Hour',
      artist: 'Lumen Trio',
      album: 'Daylight',
      lengthInSeconds: 192,
      fileName: 'green-hour.mp3',
    };
    const { title, artist, album, lengthInSeconds } = track;

    const items = toStepMusicChoices({
      music: { type: 'track', track },
      playlists: [],
      foundTracks: [toCatalogTrack('green-hour.mp3', { title, artist, album, lengthInSeconds })],
      search: '',
    });

    expect(items).toMatchObject([
      { name: 'What is already playing', isChosen: false },
      { name: 'No music', isChosen: false },
      { type: 'heading', name: 'Tracks' },
      {
        name: 'Green Hour',
        detail: 'Lumen Trio, 3:12',
        music: { type: 'track', track },
        isChosen: true,
      },
    ]);
  });

  it('lists only the playlists that match the search', () => {
    const playlists = [toTestPlaylist('Kitchen', []), toTestPlaylist('Focus', [])];

    const found = toRoutineMusicChoices({ music: undefined, playlists, search: 'kit' });
    const none = toRoutineMusicChoices({ music: undefined, playlists, search: 'opera' });

    expect(found.map(({ name }) => name)).toEqual(['Playlists', 'Kitchen']);
    expect(none).toEqual([]);
  });
});
