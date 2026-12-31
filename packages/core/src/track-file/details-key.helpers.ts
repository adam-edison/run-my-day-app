import type { PlaylistTrack } from '../playlist/playlist.domain';

export function toDetailsKey(details: PlaylistTrack): string {
  const { title, artist, album, fileName, lengthInSeconds } = details;
  const texts = [title, artist, album, fileName].map(toText);
  return JSON.stringify([...texts, Math.round(lengthInSeconds)]);
}

export function toSongKeys({ title, artist }: PlaylistTrack): string[] {
  if (title === null || artist === null) {
    return [];
  }

  const texts = [title, artist].map(text => toText(text).toLowerCase());
  return [JSON.stringify(texts)];
}

export function withDetails(all: PlaylistTrack[], added: PlaylistTrack[]): PlaylistTrack[] {
  const detailsByKey = new Map<string, PlaylistTrack>();

  for (const details of [...all, ...added]) {
    const key = toDetailsKey(details);

    if (!detailsByKey.has(key)) {
      detailsByKey.set(key, details);
    }
  }

  return [...detailsByKey.values()];
}

function toText(tag: string | null): string {
  return (tag ?? '').normalize('NFC');
}
