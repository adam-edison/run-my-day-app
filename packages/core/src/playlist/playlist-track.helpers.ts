import type { CatalogTrack } from '../music-library/music-library.domain';
import { toShownTitle } from '../music-library/track-title.helpers';
import { toDurationText } from '../routine-run/run-time.helpers';
import { formatEstimate } from '../task/task-estimate.helpers';
import type { PlaylistTrack } from './playlist.domain';

const SECONDS_PER_MINUTE = 60;

export function toPlaylistTrack(track: CatalogTrack): PlaylistTrack {
  const { path, lengthInSeconds } = track;
  const [title = null] = toTagTexts(track.title);
  const [artist = null] = toTagTexts(track.artist);
  const [album = null] = toTagTexts(track.album);
  const fileName = path.slice(path.lastIndexOf('/') + 1);
  return { title, artist, album, lengthInSeconds, fileName };
}

export function toPlaylistTrackTitle({ title, fileName }: PlaylistTrack): string {
  return toShownTitle({ title, path: fileName });
}

export function toTrackLengthText(lengthInSeconds: number): string {
  const seconds = Math.round(lengthInSeconds);
  return toDurationText(seconds);
}

export function toTotalLengthText(
  entries: { track: Pick<PlaylistTrack, 'lengthInSeconds'> }[]
): string {
  const total = entries.reduce((sum, { track }) => sum + track.lengthInSeconds, 0);
  const seconds = Math.round(total);
  const minutes = Math.round(total / SECONDS_PER_MINUTE);
  return formatEstimate(seconds < SECONDS_PER_MINUTE ? seconds : minutes * SECONDS_PER_MINUTE);
}

function toTagTexts(text: string | null): string[] {
  const cleaned = (text ?? '').replaceAll('\0', ' ').trim();
  return cleaned === '' ? [] : [cleaned];
}
