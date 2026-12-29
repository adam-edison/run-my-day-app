import type { CatalogTrack } from '../music-library/music-library.domain';
import { toPlaylistTrack } from '../playlist/playlist-track.helpers';
import { toDetailsKey } from '../track-file/closest-file.helpers';
import { findPlaylistFiles } from '../track-file/track-file.helpers';
import type { FilePlays, FilePlaysInput, PlayedTrack } from './track-play.domain';

const neverPlayed: FilePlays = { playCount: 0, lastPlayedAt: null };

export async function findFilePlays({
  file,
  playedTracks,
  earlierDetails,
  entries,
  savedFiles,
  tracks,
}: FilePlaysInput): Promise<FilePlays> {
  const playedByKey = toPlayedTracks(playedTracks);
  const playedEntries = entries.filter(({ track }) => {
    const key = toDetailsKey(track);
    return playedByKey.has(key);
  });
  const files = await findPlaylistFiles({ entries: playedEntries, savedFiles, tracks });
  const fileKey = toCatalogKey(file);
  const playlistTracks = playedEntries.flatMap(({ id, track }) => {
    const entryFile = files.get(id);
    return entryFile !== undefined && toCatalogKey(entryFile) === fileKey ? [track] : [];
  });
  const otherKeys = [...earlierDetails, ...playlistTracks].map(toDetailsKey);
  const ownKeys = new Set([fileKey, ...otherKeys]);
  const ownTracks = [...ownKeys].flatMap(key => playedByKey.get(key) ?? []);
  return ownTracks.reduce<FilePlays>(addPlays, neverPlayed);
}

export function toPlayedTracks(playedTracks: PlayedTrack[]): Map<string, PlayedTrack> {
  const tracksByKey = new Map<string, PlayedTrack>();

  for (const played of playedTracks) {
    const key = toDetailsKey(played.track);
    const known = tracksByKey.get(key);
    const joined = known === undefined ? played : { ...known, ...addPlays(known, played) };
    tracksByKey.set(key, joined);
  }

  return tracksByKey;
}

function addPlays(plays: FilePlays, { playCount, lastPlayedAt }: PlayedTrack) {
  const isLater = plays.lastPlayedAt === null || lastPlayedAt > plays.lastPlayedAt;
  return {
    playCount: plays.playCount + playCount,
    lastPlayedAt: isLater ? lastPlayedAt : (plays.lastPlayedAt ?? lastPlayedAt),
  };
}

function toCatalogKey(file: CatalogTrack): string {
  const details = toPlaylistTrack(file);
  return toDetailsKey(details);
}
