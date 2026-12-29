import { describe, expect, it } from 'vitest';

import { findTrackFiles, toChangedTracks } from '../../src/track-file/track-file';
import { toTestPlaylist, toTestTrack } from '../_fixtures/playlist/test-playlist';
import { toTestFile } from '../_fixtures/track-file/test-file';

describe('the list of changed playlist tracks', () => {
  it('lists a track of two playlists once, with both names in order', async () => {
    const tags = { title: 'Dawn', artist: 'Lumen Trio', album: 'Daylight', lengthInSeconds: 180 };
    const track = { ...tags, fileName: 'dawn.mp3' };
    const kitchen = toTestPlaylist('Kitchen', [track, track]);
    const focus = toTestPlaylist('Focus', [track]);
    const entries = [...kitchen.entries, ...focus.entries];
    const tracks = [toTestFile('01 dawn.mp3', tags)];

    const files = await findTrackFiles({ entries, savedFiles: [], tracks });

    const changedTracks = toChangedTracks([kitchen, focus], files);
    expect(changedTracks.map(changed => changed.playlistNames)).toEqual([['Focus', 'Kitchen']]);
  });

  it('orders the tracks by title, and leaves out a track that is in no playlist anymore', async () => {
    const focus = toTestPlaylist('Focus', [
      toTestTrack('Noon'),
      toTestTrack('Dusk'),
      toTestTrack('Dawn'),
    ]);
    const tracks = [toTestFile('Night.mp3', { title: 'Night' })];
    const files = await findTrackFiles({ entries: focus.entries, savedFiles: [], tracks });
    const withoutDusk = {
      ...focus,
      entries: focus.entries.filter(entry => entry.track.title !== 'Dusk'),
    };

    const changedTracks = toChangedTracks([withoutDusk], files);

    expect(changedTracks.map(changed => changed.title)).toEqual(['Dawn', 'Noon']);
  });

  it('gives no new album when the new file has no album tag', async () => {
    const tags = { title: 'Dawn', artist: 'Lumen Trio', lengthInSeconds: 180 };
    const focus = toTestPlaylist('Focus', [{ ...tags, album: 'Daylight', fileName: 'dawn.mp3' }]);
    const tracks = [toTestFile('dawn.mp3', { ...tags, album: null })];

    const files = await findTrackFiles({ entries: focus.entries, savedFiles: [], tracks });

    expect(toChangedTracks([focus], files)).toMatchObject([
      { changes: [{ detail: 'album', before: 'Daylight', after: null }] },
    ]);
  });

  it('leaves out the file name "Café.mp3" when only the way its accent is stored differs', async () => {
    const tags = { artist: 'Lumen Trio', album: 'Daylight', lengthInSeconds: 180 };
    const focus = toTestPlaylist('Focus', [{ ...tags, title: 'Cafe', fileName: 'Caf\u00e9.mp3' }]);
    const tracks = [toTestFile('Cafe\u0301.mp3', { ...tags, title: 'Coffee' })];

    const files = await findTrackFiles({ entries: focus.entries, savedFiles: [], tracks });

    const changedTracks = toChangedTracks([focus], files);
    expect(changedTracks[0]?.changes.map(change => change.detail)).toEqual(['title']);
  });
});
