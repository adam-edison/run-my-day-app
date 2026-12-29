import {
  type Playlist,
  type PlaylistOrder,
  type PlaylistRejection,
  type PlaylistTrack,
  toTotalLengthText,
} from '@run-my-day/core/playlist';
import type { PlaylistArchiveChange } from '@run-my-day/core/playlist-editor';
import type { PlaylistPickerProblem } from '@run-my-day/core/playlist-picker';
import type { NameCaptureRejection } from '@run-my-day/core/name-capture';
import { toCountText } from '@run-my-day/core/task';

const SAVE_ERRORS: Record<NameCaptureRejection, string> = {
  invalidName: 'The server rejected this name. Edit it and try again.',
  unauthorized: 'Your session has expired. Sign out and sign in again to add this playlist.',
  forbidden: 'You do not have permission to add playlists.',
};

export function toPlaylistSaveError(rejection: NameCaptureRejection | null): string | null {
  return rejection === null ? null : SAVE_ERRORS[rejection];
}

export const PLAYLIST_UNCONFIRMED_MESSAGE = 'The playlist was not added. Try again.';

const ARCHIVED_ELSEWHERE = 'This playlist was archived elsewhere.';

const EDITOR_ERRORS: Record<PlaylistRejection, string> = {
  invalidName: 'The server rejected this name. Edit it to save again.',
  unauthorized: 'Your session has expired. Sign out and sign in again to change this playlist.',
  forbidden: 'You do not have permission to change this playlist.',
  notFound: 'This playlist could not be found.',
  playlistLocked: `${ARCHIVED_ELSEWHERE} Your changes are not saved.`,
};

const UNCONFIRMED_CHANGES: Record<PlaylistArchiveChange, string> = {
  archive: 'The playlist was not archived. Try again.',
  restore: 'The playlist was not restored. Try again.',
};

export function toPlaylistEditorError(
  rejection: PlaylistRejection | null,
  unconfirmedChange: PlaylistArchiveChange | null
): string | null {
  if (rejection !== null) {
    return EDITOR_ERRORS[rejection];
  }

  return unconfirmedChange === null ? null : UNCONFIRMED_CHANGES[unconfirmedChange];
}

export function isPlaylistRejection(refusal: string): refusal is PlaylistRejection {
  return Object.hasOwn(EDITOR_ERRORS, refusal);
}

const PICKER_ERRORS: Record<PlaylistRejection, string> = {
  ...EDITOR_ERRORS,
  playlistLocked: `${ARCHIVED_ELSEWHERE} Choose another playlist.`,
};

export function toPickerError(problem: PlaylistPickerProblem | null): string | null {
  if (problem === null) {
    return null;
  }

  return problem.type === 'refused'
    ? PICKER_ERRORS[problem.rejection]
    : 'The track was not added. Try again.';
}

export const ARCHIVE_NOTICES: Record<PlaylistArchiveChange, string> = {
  archive: 'Archived. Find it in the three-dot menu.',
  restore: 'Restored.',
};

export const ORDER_LABELS: Record<PlaylistOrder, string> = {
  inOrder: 'In order',
  shuffle: 'Shuffle',
};

export function toAddedNotice(playlistName: string): string {
  return `Added to ${playlistName}.`;
}

export function toPlaylistCountText(count: number): string {
  return toCountText(count, 'playlist');
}

export function toFoundPlaylistsText(foundCount: number, playlistCount: number): string {
  return `${foundCount} of ${toPlaylistCountText(playlistCount)}`;
}

export function toTrackCountText(entries: Playlist['entries']): string {
  return toCountText(entries.length, 'track');
}

export function toTracksText(entries: { track: PlaylistTrack }[]): string {
  const count = toCountText(entries.length, 'track');
  return entries.length === 0 ? count : `${count}, ${toTotalLengthText(entries)}`;
}

export function toTrackDetailText({ artist, album }: PlaylistTrack): string {
  return `${artist ?? 'No artist'}, ${album ?? 'No album'}`;
}
