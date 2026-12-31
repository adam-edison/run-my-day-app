import { describe, expect, it } from 'vitest';

import {
  createEntryFileSearch,
  findPlaylistFiles,
  findTrackFiles,
  toChangedTracks,
} from '../../src/track-file/track-file';
import { toTestPlaylist } from '../_fixtures/playlist/test-playlist';
import { toTestFile } from '../_fixtures/track-file/test-file';

const openRoad = {
  title: 'Open Road',
  artist: 'Lumen Trio',
  album: 'Long Way Home',
  lengthInSeconds: 211,
};

describe('the file that a device plays for a playlist track', () => {
  it('lists the new file name of the renamed "Eye of the Tiger", and leaves "Workout" as it was', () => {
    const tags = {
      title: 'Eye of the Tiger',
      artist: 'Survivor',
      album: 'Eye of the Tiger',
      lengthInSeconds: 245,
    };
    const workout = toTestPlaylist('Workout', [{ ...tags, fileName: 'Eye of the Tiger.mp3' }]);
    const before = [toTestFile('Music/Eye of the Tiger.mp3', tags)];
    const after = [toTestFile('Music/Gym/01 - Eye of the Tiger.mp3', tags)];

    const files = findTrackFiles({ entries: workout.entries, savedFiles: [], before, after });

    expect(files[0]?.details).toEqual({ ...tags, fileName: '01 - Eye of the Tiger.mp3' });
    expect(toChangedTracks([workout], files)).toMatchObject([
      {
        title: 'Eye of the Tiger',
        playlistNames: ['Workout'],
        changes: [
          {
            detail: 'fileName',
            before: 'Eye of the Tiger.mp3',
            after: '01 - Eye of the Tiger.mp3',
          },
        ],
      },
    ]);
    expect(workout.entries[0]?.track.fileName).toBe('Eye of the Tiger.mp3');
  });

  it('plays the MP3 of "Eye of the Tiger" on the phone, and the FLAC on the laptop', () => {
    const tags = { title: 'Eye of the Tiger', artist: 'Survivor', lengthInSeconds: 245 };
    const track = { ...tags, album: 'Eye of the Tiger', fileName: 'Eye of the Tiger.mp3' };
    const { entries } = toTestPlaylist('Workout', [track]);
    const id = entries[0]?.id ?? '';
    const phone = [toTestFile('Music/Eye of the Tiger.mp3', { ...tags, album: track.album })];
    const laptop = [toTestFile('Rock/Survivor - Eye of the Tiger.flac', tags)];

    const onPhone = findPlaylistFiles({ entries, savedFiles: [], tracks: phone });
    const onLaptop = findPlaylistFiles({ entries, savedFiles: [], tracks: laptop });

    expect(onPhone.get(id)?.path).toBe('Music/Eye of the Tiger.mp3');
    expect(onLaptop.get(id)?.path).toBe('Rock/Survivor - Eye of the Tiger.flac');
  });

  it('follows "Open Road" through a new name, a second scan, a deleted file, its return, and a new title', () => {
    const kitchen = toTestPlaylist('Kitchen', [{ ...openRoad, fileName: 'open-road.mp3' }]);
    const { entries } = kitchen;
    const first = toTestFile('open-road.mp3', openRoad);
    const renamed = toTestFile('02 - Open Road.mp3', openRoad);
    const retitled = toTestFile('02 - Open Road.mp3', { ...openRoad, title: 'Long Road' });
    const live = toTestFile('live.mp3', {
      ...openRoad,
      album: 'Live',
      lengthInSeconds: 290,
    });
    const scans = [[first], [renamed], [renamed], [], [renamed], [retitled]].map(files => [
      ...files,
      live,
    ]);
    let savedFiles: ReturnType<typeof findTrackFiles> = [];
    let before = scans[0] ?? [];
    const results = scans.map(after => {
      savedFiles = findTrackFiles({ entries, savedFiles, before, after });
      before = after;
      const files = findPlaylistFiles({ entries, savedFiles, tracks: after });
      const paths = [...files.values()].map(file => file.path);
      const changed = toChangedTracks([kitchen], savedFiles);
      const changes = changed.flatMap(track => [track.title, ...track.changes]);
      return { paths, changes };
    });

    expect(results).toEqual([
      { paths: ['open-road.mp3'], changes: [] },
      {
        paths: ['02 - Open Road.mp3'],
        changes: [
          'Open Road',
          { detail: 'fileName', before: 'open-road.mp3', after: '02 - Open Road.mp3' },
        ],
      },
      { paths: ['02 - Open Road.mp3'], changes: [] },
      { paths: [], changes: [] },
      { paths: ['02 - Open Road.mp3'], changes: [] },
      {
        paths: ['02 - Open Road.mp3'],
        changes: ['Long Road', { detail: 'title', before: 'Open Road', after: 'Long Road' }],
      },
    ]);
  });

  it('shows the values of the file, and the last known values while the file is gone', () => {
    const track = { ...openRoad, fileName: 'open-road.mp3' };
    const { entries } = toTestPlaylist('Kitchen', [track]);
    const before = [toTestFile('open-road.mp3', openRoad)];
    const after = [toTestFile('open-road.mp3', { ...openRoad, title: 'Long Road' })];
    const savedFiles = findTrackFiles({ entries, savedFiles: [], before, after });

    const [withFile] = entries.map(createEntryFileSearch({ savedFiles, tracks: after }));
    const [withoutFile] = entries.map(createEntryFileSearch({ savedFiles, tracks: [] }));

    expect(withFile).toEqual({ shownTrack: { ...track, title: 'Long Road' }, file: after[0] });
    expect(withoutFile).toEqual({ shownTrack: { ...track, title: 'Long Road' }, file: null });
  });

  it('follows the file of another device through a new title in the first scan that it is part of', () => {
    const track = { ...openRoad, fileName: 'open-road.mp3' };
    const { entries } = toTestPlaylist('Kitchen', [track]);
    const laptopTags = { ...openRoad, album: 'Best Of' };
    const before = [toTestFile('best.flac', laptopTags)];
    const after = [toTestFile('best.flac', { ...laptopTags, title: 'Long Road' })];

    const savedFiles = findTrackFiles({ entries, savedFiles: [], before, after });

    const files = findPlaylistFiles({ entries, savedFiles, tracks: after });
    expect([...files.values()]).toEqual(after);
  });

  it('lists nothing when the laptop already had its own file for a track of the phone', () => {
    const kitchen = toTestPlaylist('Kitchen', [{ ...openRoad, fileName: 'open-road.mp3' }]);
    const laptop = [toTestFile('best.flac', { ...openRoad, album: 'Best Of' })];

    const files = findTrackFiles({ ...kitchen, savedFiles: [], before: laptop, after: laptop });

    expect(files[0]?.details.fileName).toBe('best.flac');
    expect(toChangedTracks([kitchen], files)).toEqual([]);
  });

  it('plays nothing when the file is gone and the same song is there from another album', () => {
    const { entries } = toTestPlaylist('Kitchen', [{ ...openRoad, fileName: 'open-road.mp3' }]);
    const original = toTestFile('open-road.mp3', openRoad);
    const other = toTestFile('best.mp3', { ...openRoad, album: 'Best Of' });

    const savedFiles = findTrackFiles({
      entries,
      savedFiles: [],
      before: [original, other],
      after: [other],
    });

    expect(findPlaylistFiles({ entries, savedFiles, tracks: [other] }).size).toBe(0);
  });

  it('plays the original file when it arrives on a device that played the song from another album', () => {
    const { entries } = toTestPlaylist('Kitchen', [{ ...openRoad, fileName: 'open-road.mp3' }]);
    const original = toTestFile('open-road.mp3', openRoad);
    const other = toTestFile('best.mp3', { ...openRoad, album: 'Best Of' });
    const first = findTrackFiles({ entries, savedFiles: [], before: [], after: [other] });

    const second = findTrackFiles({
      entries,
      savedFiles: first,
      before: [other],
      after: [original, other],
    });

    expect(first[0]?.details.fileName).toBe('best.mp3');
    expect(second[0]?.details.fileName).toBe('open-road.mp3');
  });

  it('plays nothing when another song of 90 seconds takes the place of the file', () => {
    const { entries } = toTestPlaylist('Kitchen', [{ ...openRoad, fileName: '01.mp3' }]);
    const before = [toTestFile('01.mp3', openRoad)];
    const after = [toTestFile('01.mp3', { ...openRoad, title: 'Tide', lengthInSeconds: 90 })];

    const savedFiles = findTrackFiles({ entries, savedFiles: [], before, after });

    expect(findPlaylistFiles({ entries, savedFiles, tracks: after }).size).toBe(0);
  });

  it('lists nothing when the same file is in another folder with a length of 0.3 seconds more', () => {
    const focus = toTestPlaylist('Focus', [{ ...openRoad, fileName: 'open-road.mp3' }]);
    const before = [toTestFile('open-road.mp3', openRoad)];
    const after = [toTestFile('Other/open-road.mp3', { ...openRoad, lengthInSeconds: 211.3 })];

    const files = findTrackFiles({ entries: focus.entries, savedFiles: [], before, after });

    expect(toChangedTracks([focus], files)).toEqual([]);
    expect(findPlaylistFiles({ ...focus, savedFiles: files, tracks: after }).size).toBe(1);
  });
});
