import { asClass } from 'awilix';

import type { AppContainer } from '../app.container';
import { OwnSoundController } from './own-sound.controller';
import type { OwnSoundRepositoryInterface, OwnSoundServiceInterface } from './own-sound.domain';
import { OwnSoundRepository } from './own-sound.repository';
import { OwnSoundService } from './own-sound.service';

export interface OwnSoundServices {
  ownSoundController: OwnSoundController;
  ownSoundService: OwnSoundServiceInterface;
  ownSoundRepository: OwnSoundRepositoryInterface;
}

export function addOwnSoundServices(container: AppContainer): void {
  container.register({
    ownSoundController: asClass(OwnSoundController).singleton(),
    ownSoundService: asClass(OwnSoundService).scoped(),
    ownSoundRepository: asClass(OwnSoundRepository).scoped(),
  });
}
