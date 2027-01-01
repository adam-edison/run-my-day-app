import type {
  CreateOwnSoundRequest,
  DeleteOwnSoundRequest,
  OwnSound,
  RenameOwnSoundRequest,
} from '@run-my-day/core/own-sound';
import { type StartSoundSettings, withoutOwnSounds } from '@run-my-day/core/task';

import type {
  OwnSoundRepositoryInterface,
  OwnSoundServiceInput,
  OwnSoundServiceInterface,
} from './own-sound.domain';

export class OwnSoundService implements OwnSoundServiceInterface {
  private readonly ownSoundRepository: OwnSoundRepositoryInterface;
  private readonly userId: string;

  constructor({ signedInUser, ownSoundRepository }: OwnSoundServiceInput) {
    this.userId = signedInUser.id;
    this.ownSoundRepository = ownSoundRepository;
  }

  createOwnSound(request: CreateOwnSoundRequest): Promise<void> {
    return this.ownSoundRepository.createOwnSound(request, this.userId);
  }

  findOwnSounds(): Promise<OwnSound[]> {
    return this.ownSoundRepository.findOwnSounds(this.userId);
  }

  renameOwnSound(request: RenameOwnSoundRequest): Promise<void> {
    return this.ownSoundRepository.renameOwnSound(request, this.userId);
  }

  deleteOwnSound(request: DeleteOwnSoundRequest): Promise<void> {
    return this.ownSoundRepository.deleteOwnSound(request, this.userId);
  }

  async toStepsWithKnownSounds<Step extends StartSoundSettings>(steps: Step[]): Promise<Step[]> {
    const usedIds = steps.flatMap(({ startSounds = [] }) =>
      startSounds.flatMap(sound => (sound.type === 'ownSound' ? [sound.ownSoundId] : []))
    );

    if (usedIds.length === 0) {
      return steps;
    }

    const ownSounds = await this.findOwnSounds();
    const unknownIds = usedIds.filter(id => !ownSounds.some(ownSound => ownSound.id === id));
    return steps.map(step =>
      step.startSounds === undefined
        ? step
        : { ...step, startSounds: withoutOwnSounds(step.startSounds, unknownIds) }
    );
  }
}
