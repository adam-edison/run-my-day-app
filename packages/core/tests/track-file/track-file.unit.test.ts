import { describe, expect, it } from 'vitest';

import { toChangedTracks, toTrackFiles } from '../../src/track-file/track-file';
import { toTestPlaylist, toTestTrack } from '../_fixtures/playlist/test-playlist';
import { toTestFile } from '../_fixtures/track-file/test-file';

describe('what a scan saves for the playlist tracks of a device', () => {
  it('lists the new file name of the renamed "Eye of the Tiger", and leaves "Workout" as it was', () => {
    const tags = {
      title: 'Eye of the Tiger',
      artist: 'Survivor',
      album: 'Eye of the Tiger',
      lengthInSeconds: 245,
    };
    const workout = toTestPlaylist('Workout', [{ ...tags, fileName: 'eye of the tiger.mp3' }]);
    const renamed = toTestFile('Music/Gym/01 - Eye of the Tiger.mp3', tags);

    const files = toTrackFiles({ entries: workout.entries, savedFiles: [], tracks: [renamed] });

    expect(files[0]?.details).toEqual({ ...tags, fileName: '01 - Eye of the Tiger.mp3' });
    expect(toChangedTracks([workout], files)).toMatchObject([
      {
        title: 'Eye of the Tiger',
        playlistNames: ['Workout'],
        changes: [
          {
            detail: 'fileName',
            before: 'eye of the tiger.mp3',
            after: '01 - Eye of the Tiger.mp3',
          },
        ],
      },
    ]);
    expect(workout.entries[0]?.track.fileName).toBe('eye of the tiger.mp3');
  });

  it('follows "Open Road" through a rename, a second scan, a deleted file, and its return', () => {
    const tags = {
      title: 'Open Road',
      artist: 'Lumen Trio',
      album: 'Long Way Home',
      lengthInSeconds: 211,
    };
    const kitchen = toTestPlaylist('Kitchen', [{ ...tags, fileName: 'open-road.mp3' }]);
    const { entries } = kitchen;
    const renamed = toTestFile('02 - Open Road.mp3', tags);
    const live = toTestFile('open road (live).mp3', {
      ...tags,
      title: 'Open Road (Live)',
      lengthInSeconds: 290,
    });

    const afterRename = toTrackFiles({ entries, savedFiles: [], tracks: [renamed, live] });
    const afterSecondScan = toTrackFiles({
      entries,
      savedFiles: afterRename,
      tracks: [renamed, live],
    });
    const afterDelete = toTrackFiles({ entries, savedFiles: afterSecondScan, tracks: [live] });
    const afterReturn = toTrackFiles({
      entries,
      savedFiles: afterDelete,
      tracks: [renamed, live],
    });

    expect(toChangedTracks([kitchen], afterRename)).toMatchObject([
      {
        changes: [{ detail: 'fileName', before: 'open-road.mp3', after: '02 - Open Road.mp3' }],
      },
    ]);
    expect(toChangedTracks([kitchen], afterSecondScan)).toEqual([]);
    expect(afterSecondScan[0]?.details.fileName).toBe('02 - Open Road.mp3');
    expect(toChangedTracks([kitchen], afterDelete)).toMatchObject([
      {
        title: 'Open Road',
        changes: [
          { detail: 'title', before: 'Open Road', after: 'Open Road (Live)' },
          { detail: 'length', before: '3:31', after: '4:50' },
          { detail: 'fileName', before: '02 - Open Road.mp3', after: 'open road (live).mp3' },
        ],
      },
    ]);
    expect(toChangedTracks([kitchen], afterReturn)).toEqual([]);
    expect(afterReturn[0]?.details.title).toBe('Open Road (Live)');
  });

  it('lists the old and the new title after the title in the tags of a file changes', () => {
    const tags = { artist: 'Lumen Trio', album: 'Daylight', lengthInSeconds: 180 };
    const focus = toTestPlaylist('Focus', [{ ...tags, title: 'Dawn', fileName: 'dawn.mp3' }]);
    const tracks = [toTestFile('dawn.mp3', { ...tags, title: 'Dawn (Remastered)' })];

    const files = toTrackFiles({ entries: focus.entries, savedFiles: [], tracks });

    expect(toChangedTracks([focus], files)).toMatchObject([
      {
        title: 'Dawn',
        changes: [{ detail: 'title', before: 'Dawn', after: 'Dawn (Remastered)' }],
      },
    ]);
  });

  it('lists nothing when the same file is in another folder with a length of 0.3 seconds more', () => {
    const tags = { title: 'Dawn', artist: 'Lumen Trio', album: 'Daylight' };
    const focus = toTestPlaylist('Focus', [
      { ...tags, lengthInSeconds: 180, fileName: 'dawn.mp3' },
    ]);
    const tracks = [toTestFile('Other/Folder/dawn.mp3', { ...tags, lengthInSeconds: 180.3 })];

    const files = toTrackFiles({ entries: focus.entries, savedFiles: [], tracks });

    expect(toChangedTracks([focus], files)).toEqual([]);
  });

  it('keeps the saved file and lists nothing when the catalog is empty', () => {
    const track = {
      title: 'Dawn',
      artist: 'Lumen Trio',
      album: 'Daylight',
      lengthInSeconds: 180,
      fileName: 'dawn.mp3',
    };
    const focus = toTestPlaylist('Focus', [track]);
    const entryId = focus.entries[0]?.id ?? '';
    const details = { ...track, fileName: '01 dawn.mp3' };
    const savedFiles = [{ entryId, details, previousDetails: track }];

    const files = toTrackFiles({ entries: focus.entries, savedFiles, tracks: [] });

    expect(files).toEqual([{ entryId, details, previousDetails: null }]);
    expect(toChangedTracks([focus], files)).toEqual([]);
  });
});

describe('the list of changed playlist tracks', () => {
  it('lists a track of two playlists once, with both names in order', () => {
    const tags = { title: 'Dawn', artist: 'Lumen Trio', album: 'Daylight', lengthInSeconds: 180 };
    const track = { ...tags, fileName: 'dawn.mp3' };
    const kitchen = toTestPlaylist('Kitchen', [track, track]);
    const focus = toTestPlaylist('Focus', [track]);
    const entries = [...kitchen.entries, ...focus.entries];
    const tracks = [toTestFile('01 dawn.mp3', tags)];

    const files = toTrackFiles({ entries, savedFiles: [], tracks });

    const changedTracks = toChangedTracks([kitchen, focus], files);
    expect(changedTracks.map(changed => changed.playlistNames)).toEqual([['Focus', 'Kitchen']]);
  });

  it('orders the tracks by title, and leaves out a track that is in no playlist anymore', () => {
    const focus = toTestPlaylist('Focus', [
      toTestTrack('Noon'),
      toTestTrack('Dusk'),
      toTestTrack('Dawn'),
    ]);
    const tracks = [toTestFile('Night.mp3', { title: 'Night' })];
    const files = toTrackFiles({ entries: focus.entries, savedFiles: [], tracks });
    const withoutDusk = {
      ...focus,
      entries: focus.entries.filter(entry => entry.track.title !== 'Dusk'),
    };

    const changedTracks = toChangedTracks([withoutDusk], files);

    expect(changedTracks.map(changed => changed.title)).toEqual(['Dawn', 'Noon']);
  });

  it('gives no new album when the new file has no album tag', () => {
    const tags = { title: 'Dawn', artist: 'Lumen Trio', lengthInSeconds: 180 };
    const focus = toTestPlaylist('Focus', [{ ...tags, album: 'Daylight', fileName: 'dawn.mp3' }]);
    const tracks = [toTestFile('dawn.mp3', { ...tags, album: null })];

    const files = toTrackFiles({ entries: focus.entries, savedFiles: [], tracks });

    expect(toChangedTracks([focus], files)).toMatchObject([
      { changes: [{ detail: 'album', before: 'Daylight', after: null }] },
    ]);
  });
});
