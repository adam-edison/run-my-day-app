import { randomUUID } from 'node:crypto';

import type { Playlist, PlaylistIdRequest, PlaylistUpdate } from '@run-my-day/core/playlist';
import type { NamedPlaylist } from '@run-my-day/core/run-music';

import type {
  NewPlaylist,
  PlaylistRepositoryInterface,
} from '../../../src/playlist/playlist.domain';
import { PlaylistNotFoundError } from '../../../src/playlist/playlist.error';

export class PlaylistRepositoryFake implements PlaylistRepositoryInterface {
  private readonly playlistsByUser = new Map<string, Playlist[]>();

  async createPlaylist({ name, operationId, userId }: NewPlaylist): Promise<Playlist> {
    const createdAt = new Date().toISOString();
    const id = operationId ?? randomUUID();
    const values = { id, createdAt, name, isArchived: false, order: 'inOrder' as const };
    const playlists = this.playlistsByUser.get(userId) ?? [];
    this.playlistsByUser.set(userId, [...playlists, { ...values, entries: [] }]);
    return { ...values, entries: [] };
  }

  async findPlaylists(userId: string): Promise<Playlist[]> {
    return structuredClone(this.playlistsByUser.get(userId) ?? []);
  }

  async getPlaylist({ id }: PlaylistIdRequest, userId: string): Promise<Playlist> {
    return structuredClone(this.requirePlaylist(id, userId));
  }

  async findPlaylistNames(ids: string[], userId: string): Promise<NamedPlaylist[]> {
    const playlists = this.playlistsByUser.get(userId) ?? [];
    return playlists.filter(({ id }) => ids.includes(id)).map(({ id, name }) => ({ id, name }));
  }

  async lockPlaylist(): Promise<void> {}

  async updatePlaylist({ id, ...fields }: PlaylistUpdate, userId: string): Promise<void> {
    Object.assign(this.requirePlaylist(id, userId), structuredClone(fields));
  }

  async setArchived({ id }: PlaylistIdRequest, isArchived: boolean, userId: string): Promise<void> {
    this.requirePlaylist(id, userId).isArchived = isArchived;
  }

  private requirePlaylist(id: string, userId: string): Playlist {
    const playlist = this.playlistsByUser.get(userId)?.find(saved => saved.id === id);

    if (playlist === undefined) {
      throw new PlaylistNotFoundError();
    }

    return playlist;
  }
}
