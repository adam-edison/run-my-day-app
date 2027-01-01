import type {
  CreateOwnSoundRequest,
  DeleteOwnSoundRequest,
  OwnSound,
  RenameOwnSoundRequest,
} from '@run-my-day/core/own-sound';

import type { OwnSoundRepositoryInterface } from '../../../src/own-sound/own-sound.domain';
import { OwnSoundNotFoundError } from '../../../src/own-sound/own-sound.error';

export class OwnSoundRepositoryFake implements OwnSoundRepositoryInterface {
  private ownSounds: OwnSound[] = [];

  createOwnSound({ operationId: id, name }: CreateOwnSoundRequest): Promise<void> {
    this.ownSounds.push({ id, createdAt: '2026-12-10T10:00:00.000Z', name });
    return Promise.resolve();
  }

  findOwnSounds(): Promise<OwnSound[]> {
    return Promise.resolve(this.ownSounds);
  }

  renameOwnSound({ id, name }: RenameOwnSoundRequest): Promise<void> {
    if (!this.ownSounds.some(ownSound => ownSound.id === id)) {
      return Promise.reject(new OwnSoundNotFoundError());
    }

    this.ownSounds = this.ownSounds.map(ownSound =>
      ownSound.id === id ? { ...ownSound, name } : ownSound
    );
    return Promise.resolve();
  }

  deleteOwnSound({ id }: DeleteOwnSoundRequest): Promise<void> {
    this.ownSounds = this.ownSounds.filter(ownSound => ownSound.id !== id);
    return Promise.resolve();
  }
}
