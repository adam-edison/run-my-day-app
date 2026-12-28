import type { CatalogTrack } from '../music-library/music-library.domain';
import { toPlaylistTrack } from '../playlist/playlist-track.helpers';
import type { PlaylistTrack } from '../playlist/playlist.domain';
import { toComparedText, toLeastTextDifference, toTextDifference } from './text-difference.helpers';
import type {
  ClosestFileSearch,
  ComparedFile,
  FileDifference,
  TextComparison,
} from './track-file.domain';

export function createClosestFileSearch(tracks: CatalogTrack[]): ClosestFileSearch {
  const files = [...tracks].sort(compareFiles).map(track => toPlaylistTrack(track));
  return createDetailsSearch(files);
}

export function createDetailsSearch(knownDetails: PlaylistTrack[]): ClosestFileSearch {
  const files = knownDetails.map(toComparedFile);
  const filesByKey = new Map<string, ComparedFile>();

  for (const file of files) {
    const key = toDetailsKey(file.details);

    if (!filesByKey.has(key)) {
      filesByKey.set(key, file);
    }
  }

  return details => {
    const key = toDetailsKey(details);
    const file = filesByKey.get(key) ?? toClosestFile(details, files);
    return file.details;
  };
}

export function toDetailsKey(details: PlaylistTrack): string {
  const texts = toTexts(details);
  return JSON.stringify([...texts, toSeconds(details)]);
}

function toClosestFile(details: PlaylistTrack, files: ComparedFile[]): ComparedFile {
  const wanted = toComparedFile(details, 0);
  const noFile = { file: wanted, difference: Infinity };
  const leastDifferences = files.map(file => ({
    file,
    difference: toDifference(wanted, file, toLeastTextDifference),
  }));
  const likely = leastDifferences.reduce(toCloser, noFile);
  const limit = toDifference(wanted, likely.file, toTextDifference);
  const candidates = leastDifferences.filter(({ difference }) => difference <= limit);
  candidates.sort((first, second) => first.difference - second.difference);
  let closest: FileDifference = noFile;

  for (const { file, difference: leastDifference } of candidates) {
    if (leastDifference > closest.difference) {
      break;
    }

    const difference = toDifference(wanted, file, toTextDifference);
    closest = toCloser(closest, { file, difference });
  }

  return closest.file;
}

function toCloser(first: FileDifference, second: FileDifference): FileDifference {
  const isEarlier = second.file.position < first.file.position;
  const isAsClose = second.difference === first.difference;
  return second.difference < first.difference || (isAsClose && isEarlier) ? second : first;
}

function toDifference(
  first: ComparedFile,
  second: ComparedFile,
  compareTexts: TextComparison
): number {
  const longest = Math.max(first.seconds, second.seconds, 1);
  const lengthDifference = Math.abs(first.seconds - second.seconds) / longest;
  const { title, artist, album, fileName } = first.texts;
  return (
    lengthDifference +
    compareTexts(title, second.texts.title) +
    compareTexts(artist, second.texts.artist) +
    compareTexts(album, second.texts.album) +
    compareTexts(fileName, second.texts.fileName)
  );
}

function toComparedFile(details: PlaylistTrack, position: number): ComparedFile {
  const [title, artist, album, fileName] = toTexts(details);
  const texts = {
    title: toComparedText(title),
    artist: toComparedText(artist),
    album: toComparedText(album),
    fileName: toComparedText(fileName),
  };
  return { details, position, texts, seconds: toSeconds(details) };
}

function toTexts(details: PlaylistTrack): [string, string, string, string] {
  const { title, artist, album, fileName } = details;
  return [toText(title), toText(artist), toText(album), toText(fileName)];
}

function toText(tag: string | null): string {
  return (tag ?? '').normalize('NFC');
}

function toSeconds({ lengthInSeconds }: PlaylistTrack): number {
  return Math.round(lengthInSeconds);
}

function compareFiles(first: CatalogTrack, second: CatalogTrack): number {
  return compareNames(first.folderId, second.folderId) || compareNames(first.path, second.path);
}

function compareNames(first: string, second: string): number {
  if (first === second) {
    return 0;
  }

  return first < second ? -1 : 1;
}
