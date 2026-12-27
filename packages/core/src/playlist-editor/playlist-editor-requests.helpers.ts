import { fromAttempt } from '../editor/attempt.helpers';
import type { PlaylistIdRequest, UpdatePlaylistRequest } from '../playlist/playlist.domain';
import type {
  PlaylistArchiveChange,
  PlaylistEditorApiInterface,
  PlaylistEditorEvent,
} from './playlist-editor.domain';

export function createPlaylistEditorRequests(playlistApi: PlaylistEditorApiInterface) {
  return {
    loadPlaylist: fromAttempt<PlaylistEditorEvent, PlaylistIdRequest>(async (request, signal) => {
      try {
        const result = await playlistApi.getPlaylist(request, signal);
        return result.type === 'loaded'
          ? { type: 'loaded', playlist: result.playlist }
          : { type: 'loadRefused', rejection: result.rejection };
      } catch {
        return { type: 'loadFailed' };
      }
    }),
    refreshPlaylist: fromAttempt<PlaylistEditorEvent, PlaylistIdRequest>(
      async (request, signal) => {
        try {
          const result = await playlistApi.getPlaylist(request, signal);
          return result.type === 'loaded'
            ? { type: 'itemRefreshed', playlist: result.playlist }
            : { type: 'refreshFailed' };
        } catch {
          return { type: 'refreshFailed' };
        }
      }
    ),
    savePlaylist: fromAttempt<PlaylistEditorEvent, UpdatePlaylistRequest>(
      async (request, signal) => {
        try {
          const result = await playlistApi.savePlaylist(request, signal);
          return result.type === 'saved'
            ? { type: 'saved', playlist: result.playlist }
            : { type: 'saveRefused', rejection: result.rejection };
        } catch {
          return { type: 'saveUnconfirmed' };
        }
      }
    ),
    archivePlaylist: fromAttempt<PlaylistEditorEvent, PlaylistIdRequest>((request, signal) => {
      const answer = playlistApi.archivePlaylist(request, signal);
      return toArchiveEvent('archive', answer);
    }),
    restorePlaylist: fromAttempt<PlaylistEditorEvent, PlaylistIdRequest>((request, signal) => {
      const answer = playlistApi.restorePlaylist(request, signal);
      return toArchiveEvent('restore', answer);
    }),
  };
}

async function toArchiveEvent(
  change: PlaylistArchiveChange,
  answer: ReturnType<PlaylistEditorApiInterface['archivePlaylist']>
): Promise<PlaylistEditorEvent> {
  try {
    const result = await answer;
    return result.type === 'saved'
      ? { type: 'archiveSaved', change }
      : { type: 'archiveRefused', rejection: result.rejection };
  } catch {
    return { type: 'archiveUnconfirmed', change };
  }
}
