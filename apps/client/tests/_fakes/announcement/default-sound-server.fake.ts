import type { DefaultSoundSettings, SaveDefaultSoundRequest } from '@run-my-day/core/announcement';

import type {
  DefaultSoundServerInterface,
  SaveDefaultSoundResult,
} from '../../../src/announcement/default-sound.domain';

export class DefaultSoundServerFake implements DefaultSoundServerInterface {
  settings: DefaultSoundSettings = { sound: 'correct', volume: 100 };

  async saveDefaultSound(request: SaveDefaultSoundRequest): Promise<SaveDefaultSoundResult> {
    this.settings = { ...this.settings, ...request };
    return { type: 'saved' };
  }

  async readDefaultSound(): Promise<DefaultSoundSettings> {
    return this.settings;
  }
}
