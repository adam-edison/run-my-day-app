import type {
  CreatePlaylistRequest,
  CreatePlaylistResult,
  LoadPlaylistResult,
  Playlist,
  PlaylistApiInterface,
  PlaylistIdRequest,
  SavePlaylistResult,
  UpdatePlaylistRequest,
} from '@run-my-day/core/playlist';
import { applyPlaylistSave } from '@run-my-day/core/sync';

const notFound = { type: 'rejected', rejection: 'notFound' } as const;

export class PlaylistApiFake implements PlaylistApiInterface {
  private playlists: Playlist[];
  private nextId = 1;

  constructor(playlists: readonly Playlist[] = []) {
    this.playlists = structuredClone([...playlists]);
  }

  get savedPlaylists(): Playlist[] {
    return structuredClone(this.playlists);
  }

  async listPlaylists(): Promise<Playlist[]> {
    return this.savedPlaylists;
  }

  async createPlaylist({
    name,
    operationId,
  }: CreatePlaylistRequest): Promise<CreatePlaylistResult> {
    const id = operationId ?? `playlist-${this.nextId}`;
    this.nextId += 1;
    const createdAt = '2026-12-27T08:00:00.000Z';
    const playlist: Playlist = {
      id,
      createdAt,
      name: name.trim(),
      isArchived: false,
      order: 'inOrder',
      entries: [],
    };
    this.playlists.push(playlist);
    return { type: 'created', playlist: structuredClone(playlist) };
  }

  async getPlaylist({ id }: PlaylistIdRequest): Promise<LoadPlaylistResult> {
    const playlist = this.savedPlaylists.find(saved => saved.id === id);
    return playlist === undefined ? notFound : { type: 'loaded', playlist };
  }

  async savePlaylist({
    changeId: _changeId,
    ...request
  }: UpdatePlaylistRequest): Promise<SavePlaylistResult> {
    const saved = this.playlists.find(playlist => playlist.id === request.id);
    const result = applyPlaylistSave(request, saved);
    return result.type === 'rejected' ? result : this.keep(result.playlist);
  }

  archivePlaylist(request: PlaylistIdRequest): Promise<SavePlaylistResult> {
    return this.setArchived(request, true);
  }

  restorePlaylist(request: PlaylistIdRequest): Promise<SavePlaylistResult> {
    return this.setArchived(request, false);
  }

  private async setArchived(
    { id }: PlaylistIdRequest,
    isArchived: boolean
  ): Promise<SavePlaylistResult> {
    const saved = this.playlists.find(playlist => playlist.id === id);
    return saved === undefined ? notFound : this.keep({ ...saved, isArchived });
  }

  private keep(playlist: Playlist): SavePlaylistResult {
    this.playlists = this.playlists.map(saved => (saved.id === playlist.id ? playlist : saved));
    return { type: 'saved', playlist: structuredClone(playlist) };
  }
}
