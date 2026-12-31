import type {
  DefaultSoundApiInterface,
  DefaultSoundChoice,
} from '../../../src/announcement/default-sound.domain';

export class DefaultSoundApiFake implements DefaultSoundApiInterface {
  async readChoice(): Promise<DefaultSoundChoice> {
    return { sound: 'correct', volume: 100, ownSound: null };
  }

  async pickSound(): Promise<void> {
    return undefined;
  }

  async saveVolume(): Promise<void> {
    return undefined;
  }

  async saveOwnSound(): Promise<void> {
    return undefined;
  }

  async pickOwnSound(): Promise<void> {
    return undefined;
  }

  async readOwnSound(): Promise<ArrayBuffer | null> {
    return null;
  }
}
