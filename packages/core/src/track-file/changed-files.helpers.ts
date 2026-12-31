import type { CatalogTrack } from '../music-library/music-library.domain';
import { toFileKey } from '../music-queue/music-queue.helpers';
import { toPlaylistTrack } from '../playlist/playlist-track.helpers';
import type { ChangedFile } from './track-file.domain';

const MOST_LENGTH_DIFFERENCE_IN_SECONDS = 2;

export function findChangedFiles(before: CatalogTrack[], after: CatalogTrack[]): ChangedFile[] {
  const goneFiles = withoutSameFiles(before, after);
  const newFiles = withoutSameFiles(after, before);
  const goneByTags = toFilesByTags(goneFiles);
  const movedFiles = new Set<CatalogTrack>();
  const changedFiles: ChangedFile[] = [];
  const otherFiles: CatalogTrack[] = [];

  for (const file of newFiles) {
    const tagsKey = toTagsKey(file);
    const moved = goneByTags.get(tagsKey)?.shift();

    if (moved === undefined) {
      otherFiles.push(file);
    } else {
      changedFiles.push({ before: moved, after: file });
      movedFiles.add(moved);
    }
  }

  const leftFiles = goneFiles.filter(file => !movedFiles.has(file));
  return [...changedFiles, ...findRetaggedFiles(leftFiles, otherFiles)];
}

function findRetaggedFiles(goneFiles: CatalogTrack[], newFiles: CatalogTrack[]): ChangedFile[] {
  const pairs = goneFiles.map(file => {
    const place = toFileKey(file);
    return [place, file] as const;
  });
  const goneByPlace = new Map(pairs);
  return newFiles.flatMap(after => {
    const place = toFileKey(after);
    const before = goneByPlace.get(place);
    return before !== undefined && hasSameLength(before, after) ? [{ before, after }] : [];
  });
}

function hasSameLength(before: CatalogTrack, after: CatalogTrack): boolean {
  const difference = Math.abs(before.lengthInSeconds - after.lengthInSeconds);
  return difference <= MOST_LENGTH_DIFFERENCE_IN_SECONDS;
}

function toFilesByTags(files: CatalogTrack[]): Map<string, CatalogTrack[]> {
  const filesByTags = new Map<string, CatalogTrack[]>();

  for (const file of files) {
    const key = toTagsKey(file);
    const sameTags = filesByTags.get(key) ?? [];
    sameTags.push(file);
    filesByTags.set(key, sameTags);
  }

  return filesByTags;
}

function withoutSameFiles(files: CatalogTrack[], others: CatalogTrack[]): CatalogTrack[] {
  const otherKeys = others.map(toPlaceAndTagsKey);
  const known = new Set(otherKeys);
  return files.filter(file => {
    const key = toPlaceAndTagsKey(file);
    return !known.has(key);
  });
}

function toPlaceAndTagsKey(file: CatalogTrack): string {
  const place = toFileKey(file);
  return JSON.stringify([place, toTagsKey(file)]);
}

function toTagsKey(file: CatalogTrack): string {
  const { title, artist, album, lengthInSeconds } = toPlaylistTrack(file);
  return JSON.stringify([title, artist, album, lengthInSeconds]);
}
