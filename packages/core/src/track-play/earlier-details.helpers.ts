import type { CatalogTrack } from '../music-library/music-library.domain';
import { toFileKey } from '../music-queue/music-queue.helpers';
import { toPlaylistTrack } from '../playlist/playlist-track.helpers';
import type { PlaylistTrack } from '../playlist/playlist.domain';
import { toDetailsKey } from '../track-file/closest-file.helpers';
import type { CatalogChange, ChangedFile, EarlierTrackDetails } from './track-play.domain';

export function toEarlierDetails({ before, after, saved }: CatalogChange): EarlierTrackDetails[] {
  const savedPairs = saved.map(({ details, earlierDetails }) => {
    const key = toDetailsKey(details);
    return [key, earlierDetails] as const;
  });
  const savedByKey = new Map(savedPairs);
  const changedByKey = new Map<string, EarlierTrackDetails>();

  for (const changed of findChangedFiles(before, after)) {
    const details = toPlaylistTrack(changed.after);
    const earlier = toPlaylistTrack(changed.before);
    const key = toDetailsKey(details);
    const earlierKey = toDetailsKey(earlier);
    const known = changedByKey.get(key)?.earlierDetails ?? savedByKey.get(key) ?? [];
    const all = [earlier, ...(savedByKey.get(earlierKey) ?? []), ...known];
    const earlierDetails = toOtherDetails(all, key);

    if (earlierDetails.length > 0) {
      changedByKey.set(key, { details, earlierDetails });
    }
  }

  return [...changedByKey.values()];
}

function findChangedFiles(before: CatalogTrack[], after: CatalogTrack[]): ChangedFile[] {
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
    return before === undefined ? [] : [{ before, after }];
  });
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

function toOtherDetails(all: PlaylistTrack[], key: string): PlaylistTrack[] {
  const pairs = all.map(details => {
    const detailsKey = toDetailsKey(details);
    return [detailsKey, details] as const;
  });
  const detailsByKey = new Map(pairs);
  detailsByKey.delete(key);
  return [...detailsByKey.values()];
}
