import { asClass } from 'awilix';

import type { AppContainer } from '../app.container';
import { PlaylistController } from './playlist.controller';
import type { PlaylistRepositoryInterface, PlaylistServiceInterface } from './playlist.domain';
import { PlaylistRepository } from './playlist.repository';
import { PlaylistService } from './playlist.service';

export interface PlaylistServices {
  playlistController: PlaylistController;
  playlistService: PlaylistServiceInterface;
  playlistRepository: PlaylistRepositoryInterface;
}

export function addPlaylistServices(container: AppContainer): void {
  container.register({
    playlistController: asClass(PlaylistController).singleton(),
    playlistService: asClass(PlaylistService).scoped(),
    playlistRepository: asClass(PlaylistRepository).scoped(),
  });
}
