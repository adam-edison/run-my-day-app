import {
  type CatalogTrack,
  catalogTagsSchema,
  type MusicFolder,
  type ReadFileTags,
} from './music-library.domain';

export const MUSIC_FOLDER_LIMIT = 20;

const audioFileExtensions = new Set([
  'mp3',
  'm4a',
  'aac',
  'flac',
  'ogg',
  'oga',
  'opus',
  'wav',
  'webm',
]);

export function hasRoomForMusicFolder(folders: MusicFolder[]): boolean {
  return folders.length < MUSIC_FOLDER_LIMIT;
}

export function isAudioFile(path: string): boolean {
  const extensionStart = path.lastIndexOf('.');
  const extension = path.slice(extensionStart + 1).toLowerCase();
  return extensionStart > 0 && audioFileExtensions.has(extension);
}

export function toCatalogTrack(folderId: string, path: string, tags: ReadFileTags): CatalogTrack {
  const catalogTags = catalogTagsSchema.parse(tags);
  return { folderId, path, ...catalogTags };
}
