import type { OwnSound, SaveOwnSoundResult } from '@run-my-day/core/own-sound';

import type { ListedOwnSound, OwnSoundApiInterface } from '../../../src/own-sound/own-sound.domain';

export class OwnSoundApiFake implements OwnSoundApiInterface {
  private readonly ownSounds: ListedOwnSound[];

  constructor(ownSounds: ListedOwnSound[] = []) {
    this.ownSounds = ownSounds;
  }

  async listOwnSounds(): Promise<ListedOwnSound[]> {
    return this.ownSounds;
  }

  async countSteps(): Promise<number> {
    return 0;
  }

  async addOwnSound(): Promise<SaveOwnSoundResult> {
    return { type: 'rejected', rejection: 'invalidName' };
  }

  async renameOwnSound({ id }: Pick<OwnSound, 'id'>): Promise<SaveOwnSoundResult> {
    const ownSound = this.ownSounds.find(saved => saved.id === id);
    return ownSound === undefined
      ? { type: 'rejected', rejection: 'notFound' }
      : { type: 'saved', ownSound };
  }

  async saveSoundFile(): Promise<void> {}

  async removeOwnSound(): Promise<void> {}

  async readSoundFile(): Promise<ArrayBuffer | null> {
    return null;
  }
}
