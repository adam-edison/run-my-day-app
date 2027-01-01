import type { NamedPlaylist } from '@run-my-day/core/run-music';

import type { PlaylistRepositoryInterface } from '../playlist/playlist.domain';
import type {
  MusicOwner,
  MusicSettingServiceInput,
  MusicSettingServiceInterface,
} from './music-setting.domain';
import { UnknownPlaylistError } from './music-setting.error';

export class MusicSettingService implements MusicSettingServiceInterface {
  private readonly playlistRepository: PlaylistRepositoryInterface;
  private readonly userId: string;

  constructor({ signedInUser, playlistRepository }: MusicSettingServiceInput) {
    this.userId = signedInUser.id;
    this.playlistRepository = playlistRepository;
  }

  async refuseUnknownPlaylists(owners: MusicOwner[]): Promise<void> {
    const named = await this.findNamedPlaylists(owners);
    const knownIds = named.map(({ id }) => id);

    if (listPlaylistIds(owners).some(id => !knownIds.includes(id))) {
      throw new UnknownPlaylistError();
    }
  }

  async findNamedPlaylists(owners: MusicOwner[]): Promise<NamedPlaylist[]> {
    const ids = listPlaylistIds(owners);
    return ids.length === 0 ? [] : this.playlistRepository.findPlaylistNames(ids, this.userId);
  }
}

function listPlaylistIds(owners: MusicOwner[]): string[] {
  const ids = owners.flatMap(({ music }) => (music?.type === 'playlist' ? [music.playlistId] : []));
  return [...new Set(ids)];
}
