import type {
  CreatePlaylistRequest,
  CreatePlaylistResult,
  LoadPlaylistResult,
  Playlist,
  PlaylistApiInterface,
  PlaylistChangeRequest,
  PlaylistCreateRejection,
  PlaylistIdRequest,
  PlaylistRejection,
  SavePlaylistResult,
  UpdatePlaylistRequest,
} from '@run-my-day/core/playlist';

import type { ServerConnectionInterface } from '../../server-connection/server-connection.domain';
import { toRejection } from '../../server-connection/server-connection.error';
import type { PlaylistApiClientInput } from '../playlist.domain';

const CREATE_REJECTION_BY_CODE: Partial<Record<string, PlaylistCreateRejection>> = {
  BAD_REQUEST: 'invalidName',
  UNAUTHORIZED: 'unauthorized',
  FORBIDDEN: 'forbidden',
};

const CHANGE_REJECTION_BY_CODE: Partial<Record<string, PlaylistRejection>> = {
  ...CREATE_REJECTION_BY_CODE,
  NOT_FOUND: 'notFound',
  LOCKED: 'playlistLocked',
};

export class PlaylistApiClient implements PlaylistApiInterface {
  private readonly serverConnection: ServerConnectionInterface;

  constructor({ serverConnection }: PlaylistApiClientInput) {
    this.serverConnection = serverConnection;
  }

  listPlaylists(signal: AbortSignal): Promise<Playlist[]> {
    return this.serverConnection.rpc.playlists.list({}, { signal });
  }

  async createPlaylist(
    request: CreatePlaylistRequest,
    signal: AbortSignal
  ): Promise<CreatePlaylistResult> {
    try {
      const playlist = await this.serverConnection.rpc.playlists.create(request, { signal });
      return { type: 'created', playlist };
    } catch (error) {
      return toRejection(error, CREATE_REJECTION_BY_CODE);
    }
  }

  async getPlaylist(request: PlaylistIdRequest, signal: AbortSignal): Promise<LoadPlaylistResult> {
    try {
      const playlist = await this.serverConnection.rpc.playlists.get(request, { signal });
      return { type: 'loaded', playlist };
    } catch (error) {
      return toRejection(error, CHANGE_REJECTION_BY_CODE);
    }
  }

  savePlaylist(request: UpdatePlaylistRequest, signal: AbortSignal): Promise<SavePlaylistResult> {
    const answer = this.serverConnection.rpc.playlists.update(request, { signal });
    return toSaveResult(answer);
  }

  archivePlaylist(
    request: PlaylistChangeRequest,
    signal: AbortSignal
  ): Promise<SavePlaylistResult> {
    const answer = this.serverConnection.rpc.playlists.archive(request, { signal });
    return toSaveResult(answer);
  }

  restorePlaylist(
    request: PlaylistChangeRequest,
    signal: AbortSignal
  ): Promise<SavePlaylistResult> {
    const answer = this.serverConnection.rpc.playlists.restore(request, { signal });
    return toSaveResult(answer);
  }
}

async function toSaveResult(answer: Promise<Playlist>): Promise<SavePlaylistResult> {
  try {
    const playlist = await answer;
    return { type: 'saved', playlist };
  } catch (error) {
    return toRejection(error, CHANGE_REJECTION_BY_CODE);
  }
}
