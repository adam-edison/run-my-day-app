import type {
  CreateOwnSoundRequest,
  DeleteOwnSoundRequest,
  OwnSound,
  RenameOwnSoundRequest,
} from '@run-my-day/core/own-sound';

import type {
  OwnSoundServerInterface,
  OwnSoundServerResult,
} from '../../../src/own-sound/own-sound.domain';

export class OwnSoundServerFake implements OwnSoundServerInterface {
  private saved: OwnSound[];

  constructor(ownSounds: OwnSound[] = []) {
    this.saved = [...ownSounds];
  }

  get ownSounds(): OwnSound[] {
    return structuredClone(this.saved);
  }

  async listOwnSounds(): Promise<OwnSound[]> {
    return this.ownSounds;
  }

  async createOwnSound({
    operationId,
    name,
  }: CreateOwnSoundRequest): Promise<OwnSoundServerResult> {
    this.saved.push({ id: operationId, name, createdAt: '2026-12-18T06:00:00.000Z' });
    return { type: 'saved' };
  }

  async renameOwnSound({ id, name }: RenameOwnSoundRequest): Promise<OwnSoundServerResult> {
    if (!this.saved.some(ownSound => ownSound.id === id)) {
      return { type: 'rejected', rejection: 'notFound' };
    }

    this.saved = this.saved.map(ownSound =>
      ownSound.id === id ? { ...ownSound, name } : ownSound
    );
    return { type: 'saved' };
  }

  async deleteOwnSound({ id }: DeleteOwnSoundRequest): Promise<OwnSoundServerResult> {
    this.saved = this.saved.filter(ownSound => ownSound.id !== id);
    return { type: 'saved' };
  }
}
