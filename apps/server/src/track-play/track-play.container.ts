import { asClass } from 'awilix';

import type { AppContainer } from '../app.container';
import type { PlaylistServices } from '../playlist/playlist.container';
import { TrackPlayController } from './track-play.controller';
import type { TrackPlayRepositoryInterface, TrackPlayServiceInterface } from './track-play.domain';
import { TrackPlayRepository } from './track-play.repository';
import { TrackPlayService } from './track-play.service';

export interface MusicServices extends PlaylistServices {
  trackPlayController: TrackPlayController;
  trackPlayService: TrackPlayServiceInterface;
  trackPlayRepository: TrackPlayRepositoryInterface;
}

export function addTrackPlayServices(container: AppContainer): void {
  container.register({
    trackPlayController: asClass(TrackPlayController).singleton(),
    trackPlayService: asClass(TrackPlayService).scoped(),
    trackPlayRepository: asClass(TrackPlayRepository).scoped(),
  });
}
