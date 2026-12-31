import { asClass } from 'awilix';

import type { AppContainer } from '../app.container';
import type { MusicSettingServiceInterface } from '../music-setting/music-setting.domain';
import { MusicSettingService } from '../music-setting/music-setting.service';
import { PlaylistController } from './playlist.controller';
import type {
  PlaylistRepositoryInterface,
  PlaylistServiceInterface,
  TrackRepositoryInterface,
} from './playlist.domain';
import { PlaylistRepository } from './playlist.repository';
import { PlaylistService } from './playlist.service';
import { TrackRepository } from './track.repository';

export interface PlaylistServices {
  playlistController: PlaylistController;
  playlistService: PlaylistServiceInterface;
  playlistRepository: PlaylistRepositoryInterface;
  trackRepository: TrackRepositoryInterface;
  musicSettingService: MusicSettingServiceInterface;
}

export function addPlaylistServices(container: AppContainer): void {
  container.register({
    playlistController: asClass(PlaylistController).singleton(),
    playlistService: asClass(PlaylistService).scoped(),
    playlistRepository: asClass(PlaylistRepository).scoped(),
    trackRepository: asClass(TrackRepository).scoped(),
    musicSettingService: asClass(MusicSettingService).scoped(),
  });
}
