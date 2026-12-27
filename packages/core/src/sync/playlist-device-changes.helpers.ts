import { toPlaylistUpdate } from '../playlist/playlist-update.helpers';
import {
  type Playlist,
  type UpdatePlaylistRequest,
  updatePlaylistRequestSchema,
} from '../playlist/playlist.domain';
import type { DevicePlaylistChange } from './device-changes.domain';

export function applyPlaylistSave(
  request: UpdatePlaylistRequest,
  saved: Playlist | undefined
): DevicePlaylistChange {
  const parsed = updatePlaylistRequestSchema.safeParse(request);

  if (!parsed.success) {
    return { type: 'rejected', rejection: 'invalidName' };
  }

  const result = toPlaylistUpdate(parsed.data, saved);

  if (result.type === 'refused' || saved === undefined) {
    const rejection = result.type === 'refused' ? result.rejection : 'notFound';
    return { type: 'rejected', rejection };
  }

  return { type: 'changed', playlist: { ...saved, ...result.update } };
}
