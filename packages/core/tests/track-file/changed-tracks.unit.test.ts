import { describe, expect, it } from 'vitest';

import { findTrackFiles, toChangedTracks } from '../../src/track-file/track-file';
import { toTestPlaylist, toTestTrack } from '../_fixtures/playlist/test-playlist';
import { toTestFile } from '../_fixtures/track-file/test-file';

const dawn = { title: 'Dawn', artist: 'Lumen Trio', album: 'Daylight', lengthInSeconds: 180 };

describe('the list of changed playlist tracks', () => {
  it('lists a track of two playlists once, with both names in order', () => {
    const track = { ...dawn, fileName: 'dawn.mp3' };
    const kitchen = toTestPlaylist('Kitchen', [track, track]);
    const focus = toTestPlaylist('Focus', [track]);
    const entries = [...kitchen.entries, ...focus.entries];
    const after = [toTestFile('01 dawn.mp3', dawn)];

    const files = findTrackFiles({ entries, savedFiles: [], before: [], after });

    const changedTracks = toChangedTracks([kitchen, focus], files);
    expect(changedTracks.map(changed => changed.playlistNames)).toEqual([['Focus', 'Kitchen']]);
  });

  it('orders the tracks by title, and leaves out a track that is in no playlist anymore', () => {
    const tracks = [toTestTrack('Noon'), toTestTrack('Dusk'), toTestTrack('Dawn')];
    const focus = toTestPlaylist('Focus', tracks);
    const after = tracks.map(({ fileName, ...tags }) => toTestFile(`new-${fileName}`, tags));
    const files = findTrackFiles({ entries: focus.entries, savedFiles: [], before: [], after });
    const withoutDusk = {
      ...focus,
      entries: focus.entries.filter(entry => entry.track.title !== 'Dusk'),
    };

    const changedTracks = toChangedTracks([withoutDusk], files);

    expect(changedTracks.map(changed => changed.title)).toEqual(['Dawn', 'Noon']);
  });

  it('gives no new album when the file lost its album tag', () => {
    const focus = toTestPlaylist('Focus', [{ ...dawn, fileName: 'dawn.mp3' }]);
    const before = [toTestFile('dawn.mp3', dawn)];
    const after = [toTestFile('dawn.mp3', { ...dawn, album: null })];

    const files = findTrackFiles({ entries: focus.entries, savedFiles: [], before, after });

    expect(toChangedTracks([focus], files)).toMatchObject([
      { changes: [{ detail: 'album', before: 'Daylight', after: null }] },
    ]);
  });

  it('leaves out the file name "Café.mp3" when only the way its accent is stored differs', () => {
    const track = { ...dawn, title: 'Cafe', fileName: 'Caf\u00e9.mp3' };
    const focus = toTestPlaylist('Focus', [track]);
    const after = [toTestFile('Cafe\u0301.mp3', { ...dawn, title: 'Cafe', album: 'Dusk' })];

    const files = findTrackFiles({ entries: focus.entries, savedFiles: [], before: [], after });

    const changedTracks = toChangedTracks([focus], files);
    expect(changedTracks[0]?.changes.map(change => change.detail)).toEqual(['album']);
  });
});
