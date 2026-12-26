import { asClass } from 'awilix';

import type { AppContainer } from '../app.container';
import { MediaButtonsController } from './media-buttons.controller';
import type {
  MediaButtonsRepositoryInterface,
  MediaButtonsServiceInterface,
} from './media-buttons.domain';
import { MediaButtonsRepository } from './media-buttons.repository';
import { MediaButtonsService } from './media-buttons.service';

export interface MediaButtonsServices {
  mediaButtonsController: MediaButtonsController;
  mediaButtonsService: MediaButtonsServiceInterface;
  mediaButtonsRepository: MediaButtonsRepositoryInterface;
}

export function addMediaButtonsServices(container: AppContainer): void {
  container.register({
    mediaButtonsController: asClass(MediaButtonsController).singleton(),
    mediaButtonsService: asClass(MediaButtonsService).scoped(),
    mediaButtonsRepository: asClass(MediaButtonsRepository).scoped(),
  });
}
