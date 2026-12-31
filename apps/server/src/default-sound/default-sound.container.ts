import { asClass } from 'awilix';

import type { AppContainer } from '../app.container';
import { DefaultSoundController } from './default-sound.controller';
import type {
  DefaultSoundRepositoryInterface,
  DefaultSoundServiceInterface,
} from './default-sound.domain';
import { DefaultSoundRepository } from './default-sound.repository';
import { DefaultSoundService } from './default-sound.service';

export interface DefaultSoundServices {
  defaultSoundController: DefaultSoundController;
  defaultSoundService: DefaultSoundServiceInterface;
  defaultSoundRepository: DefaultSoundRepositoryInterface;
}

export function addDefaultSoundServices(container: AppContainer): void {
  container.register({
    defaultSoundController: asClass(DefaultSoundController).singleton(),
    defaultSoundService: asClass(DefaultSoundService).scoped(),
    defaultSoundRepository: asClass(DefaultSoundRepository).scoped(),
  });
}
