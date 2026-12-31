import type { DefaultSoundSettings, SaveDefaultSoundRequest } from '@run-my-day/core/announcement';

import type {
  DefaultSoundRepositoryInterface,
  DefaultSoundServiceInput,
  DefaultSoundServiceInterface,
} from './default-sound.domain';

export class DefaultSoundService implements DefaultSoundServiceInterface {
  private readonly defaultSoundRepository: DefaultSoundRepositoryInterface;
  private readonly userId: string;

  constructor({ signedInUser, defaultSoundRepository }: DefaultSoundServiceInput) {
    this.userId = signedInUser.id;
    this.defaultSoundRepository = defaultSoundRepository;
  }

  findDefaultSound(): Promise<DefaultSoundSettings> {
    return this.defaultSoundRepository.findDefaultSound(this.userId);
  }

  saveDefaultSound(request: SaveDefaultSoundRequest): Promise<void> {
    return this.defaultSoundRepository.saveDefaultSound(request, this.userId);
  }
}
