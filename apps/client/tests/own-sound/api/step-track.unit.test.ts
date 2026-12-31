import { describe, expect, it, vi } from 'vitest';

import { StepTrackClient } from '../../../src/own-sound/api/step-track.client';
import { chooseFile } from '../../_fixtures/announcement/chosen-file';
import { toCatalogTrack } from '../../_fixtures/music-library/catalog-track';

const song = toCatalogTrack('Rock/song.mp3', {
  title: 'Song',
  artist: null,
  album: null,
  lengthInSeconds: 200,
});
const item = {
  id: 'item-1',
  type: 'track' as const,
  track: { title: 'Song', artist: null, album: null, lengthInSeconds: 200, fileName: 'song.mp3' },
};

describe('a music track as a sound of a step', () => {
  it('finds the file of the track on this device, and plays its first 6 seconds', async () => {
    chooseFile(null);
    const opened: string[] = [];
    const client = new StepTrackClient({
      musicCatalog: { listPlayableTracks: async () => [song], listTrackFiles: async () => [] },
      musicFolderAccess: {
        requestAccess: async () => 'allowed',
        openFile: async ({ path }) => {
          opened.push(path);
          return { type: 'opened', file: new Blob(['60']) };
        },
      },
    });

    const files = await client.findFiles([item]);
    const bytes = await client.readTrackSound(item);

    const headerBytes = 44;
    const samplesPerSecond = 1000;
    const bytesPerSample = 2;
    expect([...files]).toEqual([['item-1', song]]);
    expect(opened).toEqual(['Rock/song.mp3']);
    expect(bytes?.byteLength).toBe(headerBytes + 6 * samplesPerSecond * bytesPerSample);
  });

  it('reads the library once for a track that it already found', async () => {
    const listPlayableTracks = vi.fn(async () => [song]);
    const client = new StepTrackClient({
      musicCatalog: { listPlayableTracks, listTrackFiles: async () => [] },
      musicFolderAccess: {
        requestAccess: async () => 'allowed',
        openFile: async () => ({ type: 'notFound' }),
      },
    });

    await client.findFiles([item]);
    await client.readTrackSound(item);

    expect(listPlayableTracks).toHaveBeenCalledTimes(1);
  });

  it('has no sound when the track is not on this device', async () => {
    const client = new StepTrackClient({
      musicCatalog: { listPlayableTracks: async () => [], listTrackFiles: async () => [] },
      musicFolderAccess: {
        requestAccess: async () => 'allowed',
        openFile: async () => ({ type: 'opened', file: new Blob(['60']) }),
      },
    });

    expect((await client.findFiles([item])).size).toBe(0);
    expect(await client.readTrackSound(item)).toBeNull();
  });

  it('asks once for a folder that you refuse, and opens no file in it', async () => {
    const asked: string[] = [];
    const client = new StepTrackClient({
      musicCatalog: { listPlayableTracks: async () => [song], listTrackFiles: async () => [] },
      musicFolderAccess: {
        requestAccess: async folderId => {
          asked.push(folderId);
          return 'refused';
        },
        openFile: async () => {
          asked.push('file');
          return { type: 'refused' };
        },
      },
    });

    const answer = await client.requestAccess([song.folderId]);
    const bytes = await client.readTrackSound(item);

    expect(answer).toBe('refused');
    expect(bytes).toBeNull();
    expect(asked).toEqual([song.folderId]);
  });
});
