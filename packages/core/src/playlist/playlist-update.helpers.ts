import { applyEntryListChanges } from '../change/item-changes.helpers';
import type { Playlist, PlaylistUpdateResult, UpdatePlaylistRequest } from './playlist.domain';

export function toPlaylistUpdate(
  { id, name, order, entryChanges }: UpdatePlaylistRequest,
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
  const update = { id, name: name ?? saved.name, order: order ?? saved.order, entries };
  return { type: 'update', update };
}
