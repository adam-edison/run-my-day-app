import type { DefaultSoundName, SaveDefaultSoundRequest } from '@run-my-day/core/announcement';
import { toItemId } from '@run-my-day/core/sync';

import type {
  DefaultSoundApiInterface,
  DefaultSoundChoice,
  DeviceDefaultSoundClientInput,
  NewOwnSound,
} from '../../announcement/default-sound.domain';
import {
  markOwnSound,
  readDefaultSoundSettings,
  readOwnSound,
  readOwnSoundBytes,
  replaceOwnSound,
  saveDefaultSoundSettings,
} from '../device-default-sound-rows.helpers';
import { queueChange } from './device-outbox.client';

export class DeviceDefaultSoundClient implements DefaultSoundApiInterface {
  private readonly device: DeviceDefaultSoundClientInput;

  constructor(device: DeviceDefaultSoundClientInput) {
    this.device = device;
  }

  async readChoice(): Promise<DefaultSoundChoice> {
    const { database } = await this.device.deviceLoader.whenOpen();
    return { ...readDefaultSoundSettings(database), ownSound: readOwnSound(database) };
  }

  pickSound(sound: DefaultSoundName): Promise<void> {
    return this.saveSettings({ sound });
  }

  saveVolume(volume: number): Promise<void> {
    return this.saveSettings({ volume });
  }

  async saveOwnSound(sound: NewOwnSound): Promise<void> {
    const { deviceData, deviceLoader, ids } = this.device;
    const { database } = await deviceLoader.whenOpen();
    const id = ids.createId();
    replaceOwnSound(database, id, sound);
    deviceData.notify('ownSoundChanged');
  }

  async pickOwnSound(): Promise<void> {
    const { deviceData, deviceLoader } = this.device;
    const { database } = await deviceLoader.whenOpen();
    markOwnSound(database, true);
    deviceData.notify('ownSoundChanged');
  }

  async readOwnSound(id: string): Promise<ArrayBuffer | null> {
    const { database } = await this.device.deviceLoader.whenOpen();
    return readOwnSoundBytes(database, id);
  }

  private async saveSettings(request: SaveDefaultSoundRequest): Promise<void> {
    const { deviceLoader, ids } = this.device;
    const { database } = await deviceLoader.whenOpen();
    const change = { type: 'saveDefaultSound' as const, request };
    const entry = { id: ids.createId(), change };
    const itemId = toItemId(entry);
    database.transaction(transaction => {
      saveDefaultSoundSettings(transaction, request);
      queueChange(transaction, { entry, itemId });
    });
    deviceLoader.queueChange();
  }
}
