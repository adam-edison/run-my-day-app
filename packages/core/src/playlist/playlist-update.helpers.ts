import { applyEntryListChanges } from '../change/item-changes.helpers';
import type { Playlist, PlaylistUpdateResult, UpdatePlaylistRequest } from './playlist.domain';

export function toPlaylistUpdate(
  { id, name, entryChanges }: UpdatePlaylistRequest,
  saved: Playlist | undefined
): PlaylistUpdateResult {
  if (saved === undefined) {
    return { type: 'refused', rejection: 'notFound' };
  }

  if (saved.isArchived) {
    return { type: 'refused', rejection: 'playlistLocked' };
  }

  const entries =
    entryChanges === undefined ? saved.entries : applyEntryListChanges(saved.entries, entryChanges);
  return { type: 'update', update: { id, name: name ?? saved.name, entries } };
}
