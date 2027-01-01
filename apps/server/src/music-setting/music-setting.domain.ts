import type { NamedPlaylist, StepMusic } from '@run-my-day/core/run-music';

import type { SignedInUser } from '../authentication/authentication.domain';
import type { PlaylistRepositoryInterface } from '../playlist/playlist.domain';

export type MusicOwner = { music?: StepMusic | undefined };

export interface PlaylistMusicRow {
  musicType: StepMusic['type'];
  musicPlaylistId: string | null;
}

export interface MusicSettingServiceInterface {
  refuseUnknownPlaylists(owners: MusicOwner[]): Promise<void>;
  findNamedPlaylists(owners: MusicOwner[]): Promise<NamedPlaylist[]>;
}

export interface MusicSettingServiceInput {
  signedInUser: SignedInUser;
  playlistRepository: PlaylistRepositoryInterface;
}
