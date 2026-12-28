import type { TagsRead } from '@run-my-day/core/music-library-screen';
import { type IAudioMetadata, parseBlob } from 'music-metadata';

import { toBufferedFile } from '../buffered-file';
import type { MusicTagsInterface } from '../music-library.domain';

const MILLISECONDS_PER_SECOND = 1000;

const headerOptions = { skipCovers: true, id3v23Separator: '' };

const lengthTagIds = new Set(['TLEN', 'TLE']);

const contentErrorNames = new Set([
  'CouldNotDetermineFileTypeError',
  'UnsupportedFileTypeError',
  'UnexpectedFileContentError',
  'FieldDecodingError',
  'InternalParserError',
  'EndOfStreamError',
]);

export class MusicTagsClient implements MusicTagsInterface {
  async readTags(file: Blob): Promise<TagsRead> {
    try {
      const bufferedFile = toBufferedFile(file);
      const metadata = await readMetadata(bufferedFile);
      const { common } = metadata;
      const tags = {
        title: common.title,
        artist: common.artist,
        album: common.album,
        albumArtist: common.albumArtist,
        discNumber: common.discNumber,
        trackNumber: common.trackNumber,
        genres: common.genres,
        year: common.year,
        bpm: common.bpm,
        key: common.key,
        language: common.language,
        mood: common.mood,
        lengthInSeconds: metadata.format.duration ?? readLengthTag(metadata),
      };
      return { type: 'read', tags };
    } catch (error) {
      return { type: isContentError(error) ? 'unreadable' : 'notRead' };
    }
  }
}

async function readMetadata(file: Blob): Promise<IAudioMetadata> {
  const metadata = await parseBlob(file, headerOptions);
  const isLengthAtFileEnd = metadata.format.container === 'Ogg';

  if (metadata.format.duration !== undefined || !isLengthAtFileEnd) {
    return metadata;
  }

  return parseBlob(file, { ...headerOptions, duration: true });
}

function isContentError(error: unknown): boolean {
  return error instanceof Error && contentErrorNames.has(error.name);
}

function readLengthTag({ native }: IAudioMetadata): number | undefined {
  const tags = Object.values(native).flat();
  const lengthTag = tags.find(tag => lengthTagIds.has(tag.id));
  const milliseconds = Number(lengthTag?.value);
  return milliseconds > 0 ? milliseconds / MILLISECONDS_PER_SECOND : undefined;
}
