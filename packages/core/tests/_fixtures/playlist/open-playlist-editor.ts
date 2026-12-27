import { vi } from 'vitest';

import type { Playlist, PlaylistApiInterface } from '../../../src/playlist/playlist';
import { applyPlaylistSave } from '../../../src/sync/sync';
import { createPlaylistEditorMachine } from '../../../src/playlist-editor/playlist-editor';
import { startOpenActor } from '../open-actor';

export async function startPlaylistEditor(playlist: Playlist) {
  let saved = playlist;
  const playlistApi = {
    getPlaylist: vi.fn<PlaylistApiInterface['getPlaylist']>(async () => ({
      type: 'loaded',
      playlist: saved,
    })),
    savePlaylist: vi.fn<PlaylistApiInterface['savePlaylist']>(async request => {
      const result = applyPlaylistSave(request, saved);

      if (result.type === 'rejected') {
        return result;
      }

      saved = result.playlist;
      return { type: 'saved', playlist: saved };
    }),
    archivePlaylist: vi.fn<PlaylistApiInterface['archivePlaylist']>(async () => {
      saved = { ...saved, isArchived: true };
      return { type: 'saved', playlist: saved };
    }),
    restorePlaylist: vi.fn<PlaylistApiInterface['restorePlaylist']>(async () => {
      saved = { ...saved, isArchived: false };
      return { type: 'saved', playlist: saved };
    }),
  };
  const actor = await startOpenActor(createPlaylistEditorMachine(playlistApi, playlist));
  return {
    actor,
    playlistApi,
    readSaved: () => saved,
    changeElsewhere(change: Partial<Playlist>): void {
      saved = { ...saved, ...change };
    },
  };
}
