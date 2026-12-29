import {
  type CreatePlaylistRequest,
  type CreatePlaylistResult,
  createPlaylistRequestSchema,
  type LoadPlaylistResult,
  type Playlist,
  type PlaylistApiInterface,
  type PlaylistChangeRequest,
  type PlaylistIdRequest,
  type SavePlaylistResult,
  type UpdatePlaylistRequest,
} from '@run-my-day/core/playlist';
import { applyPlaylistSave } from '@run-my-day/core/sync';

import { startCreation } from '../device-creation.helpers';
import type { DeviceClientInput, DeviceStoreInterface } from '../device-data.domain';

export class DevicePlaylistClient implements PlaylistApiInterface {
  private readonly device: DeviceClientInput;

  constructor(device: DeviceClientInput) {
    this.device = device;
  }

  async listPlaylists(signal: AbortSignal): Promise<Playlist[]> {
    const store = await this.openStore(signal);
    return store.readPlaylists();
  }

  async createPlaylist(input: CreatePlaylistRequest): Promise<CreatePlaylistResult> {
    const parsed = createPlaylistRequestSchema.safeParse(input);

    if (!parsed.success) {
      return { type: 'rejected', rejection: 'invalidName' };
    }

    const { store, request, item } = await startCreation(this.device, parsed.data);
    const playlist: Playlist = { ...item, order: 'inOrder' };
    const entry = { id: item.id, change: { type: 'createPlaylist' as const, request } };
    store.savePlaylist(playlist, { entry, itemId: item.id });
    this.device.deviceLoader.queueChange();
    return { type: 'created', playlist };
  }

  async getPlaylist({ id }: PlaylistIdRequest, signal: AbortSignal): Promise<LoadPlaylistResult> {
    const store = await this.openStore(signal);
    const playlist = store.readPlaylists().find(saved => saved.id === id);
    return playlist === undefined
      ? { type: 'rejected', rejection: 'notFound' }
      : { type: 'loaded', playlist };
  }

  async savePlaylist(
    request: UpdatePlaylistRequest,
    signal: AbortSignal
  ): Promise<SavePlaylistResult> {
    const store = await this.openStore(signal);
    const saved = store.readPlaylists().find(playlist => playlist.id === request.id);
    const result = applyPlaylistSave(request, saved);

    if (result.type === 'rejected') {
      return result;
    }

    const change = { type: 'updatePlaylist' as const, request };
    const entry = { id: this.device.ids.createId(), change };
    store.savePlaylist(result.playlist, { entry, itemId: request.id });
    this.device.deviceLoader.queueChange();
    return { type: 'saved', playlist: result.playlist };
  }

  archivePlaylist(
    request: PlaylistChangeRequest,
    signal: AbortSignal
  ): Promise<SavePlaylistResult> {
    return this.setArchived(request, true, signal);
  }

  restorePlaylist(
    request: PlaylistChangeRequest,
    signal: AbortSignal
  ): Promise<SavePlaylistResult> {
    return this.setArchived(request, false, signal);
  }

  private async setArchived(
    { id }: PlaylistIdRequest,
    isArchived: boolean,
    signal: AbortSignal
  ): Promise<SavePlaylistResult> {
    const store = await this.openStore(signal);
    const before = store.readPlaylists().find(saved => saved.id === id);

    if (before === undefined) {
      return { type: 'rejected', rejection: 'notFound' };
    }

    const playlist = { ...before, isArchived };
    const type = isArchived ? ('archivePlaylist' as const) : ('restorePlaylist' as const);
    const entry = { id: this.device.ids.createId(), change: { type, request: { id } } };
    store.savePlaylist(playlist, { entry, itemId: id });
    this.device.deviceLoader.queueChange();
    return { type: 'saved', playlist };
  }

  private async openStore(signal: AbortSignal): Promise<DeviceStoreInterface> {
    const { store } = await this.device.deviceLoader.whenLoaded(signal);

    if (!store.hasLoadedPlaylists()) {
      throw new Error('This device has no copy of the playlists yet');
    }

    return store;
  }
}
