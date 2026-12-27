import {
  type CreatePlaylistRequest,
  type Playlist,
  type PlaylistIdRequest,
  toPlaylistUpdate,
  type UpdatePlaylistRequest,
} from '@run-my-day/core/playlist';

import type {
  PlaylistRepositoryInterface,
  PlaylistServiceInput,
  PlaylistServiceInterface,
} from './playlist.domain';
import { PlaylistArchivedError, PlaylistNotFoundError } from './playlist.error';

export class PlaylistService implements PlaylistServiceInterface {
  private readonly playlistRepository: PlaylistRepositoryInterface;
  private readonly userId: string;

  constructor({ signedInUser, playlistRepository }: PlaylistServiceInput) {
    this.userId = signedInUser.id;
    this.playlistRepository = playlistRepository;
  }

  createPlaylist(request: CreatePlaylistRequest): Promise<Playlist> {
    return this.playlistRepository.createPlaylist({ ...request, userId: this.userId });
  }

  findPlaylists(): Promise<Playlist[]> {
    return this.playlistRepository.findPlaylists(this.userId);
  }

  getPlaylist(request: PlaylistIdRequest): Promise<Playlist> {
    return this.playlistRepository.getPlaylist(request, this.userId);
  }

  async updatePlaylist(request: UpdatePlaylistRequest): Promise<Playlist> {
    await this.playlistRepository.lockPlaylist(request, this.userId);
    const saved = await this.getPlaylist(request);
    const result = toPlaylistUpdate(request, saved);

    if (result.type === 'refused') {
      throw result.rejection === 'notFound'
        ? new PlaylistNotFoundError()
        : new PlaylistArchivedError();
    }

    await this.playlistRepository.updatePlaylist(result.update, this.userId);
    return this.getPlaylist(request);
  }

  async setArchived(request: PlaylistIdRequest, isArchived: boolean): Promise<Playlist> {
    await this.playlistRepository.setArchived(request, isArchived, this.userId);
    return this.getPlaylist(request);
  }
}
