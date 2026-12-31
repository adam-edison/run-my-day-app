import {
  countStepsWithOwnSound,
  createOwnSoundRequestSchema,
  type OwnSound,
  renameOwnSoundRequestSchema,
  type SaveOwnSoundResult,
  toOrderedOwnSounds,
  toOwnSoundName,
} from '@run-my-day/core/own-sound';
import type { SpeechFile } from '@run-my-day/core/speech-preparation';

import type { NewOwnSound } from '../../announcement/default-sound.domain';
import type {
  DeviceOwnSoundClientInput,
  ListedOwnSound,
  OwnSoundApiInterface,
} from '../../own-sound/own-sound.domain';
import type { DeviceStores } from '../device-data.domain';
import {
  readListedOwnSounds,
  readOwnSounds,
  readSoundFileBytes,
  replaceSoundFile,
  takeSoundFromTasks,
  writeOwnSounds,
} from '../device-own-sound-rows.helpers';
import { readLoads } from '../device-load-rows.helpers';
import { queueChange } from './device-outbox.client';

export class DeviceOwnSoundClient implements OwnSoundApiInterface {
  private readonly device: DeviceOwnSoundClientInput;

  constructor(device: DeviceOwnSoundClientInput) {
    this.device = device;
  }

  async listOwnSounds(signal: AbortSignal): Promise<ListedOwnSound[]> {
    const { database } = await this.openStores(signal);
    return readListedOwnSounds(database);
  }

  async countSteps(id: string): Promise<number> {
    const { store } = await this.device.deviceLoader.whenOpen();
    const steps = store.readTasks().flatMap(task => task.steps);
    return countStepsWithOwnSound(steps, id);
  }

  async addOwnSound(sound: NewOwnSound, signal: AbortSignal): Promise<SaveOwnSoundResult> {
    const operationId = this.device.ids.createId();
    const name = toOwnSoundName(sound.name);
    const parsed = createOwnSoundRequestSchema.safeParse({ name, operationId });

    if (!parsed.success) {
      return { type: 'rejected', rejection: 'invalidName' };
    }

    const createdAt = this.device.clock.now().toISOString();
    const ownSound = { id: operationId, createdAt, name: parsed.data.name };
    const { database } = await this.openStores(signal);
    const change = { type: 'createOwnSound' as const, request: parsed.data };
    database.transaction(transaction => {
      const ownSounds = toOrderedOwnSounds([...readOwnSounds(transaction), ownSound]);
      writeOwnSounds(transaction, ownSounds);
      replaceSoundFile(transaction, operationId, sound);
      queueChange(transaction, { entry: { id: operationId, change }, itemId: operationId });
    });
    this.device.deviceLoader.queueChange();
    this.device.deviceData.notify('ownSoundChanged');
    return { type: 'saved', ownSound };
  }

  async renameOwnSound(
    { id, name }: Pick<OwnSound, 'id' | 'name'>,
    signal: AbortSignal
  ): Promise<SaveOwnSoundResult> {
    const parsed = renameOwnSoundRequestSchema.safeParse({ id, name });

    if (!parsed.success) {
      return { type: 'rejected', rejection: 'invalidName' };
    }

    const { database } = await this.openStores(signal);
    const before = readOwnSounds(database).find(ownSound => ownSound.id === id);

    if (before === undefined) {
      return { type: 'rejected', rejection: 'notFound' };
    }

    const ownSound = { ...before, name: parsed.data.name };
    const change = { type: 'renameOwnSound' as const, request: parsed.data };
    const entry = { id: this.device.ids.createId(), change };
    database.transaction(transaction => {
      const others = readOwnSounds(transaction).filter(other => other.id !== id);
      const ownSounds = toOrderedOwnSounds([...others, ownSound]);
      writeOwnSounds(transaction, ownSounds);
      queueChange(transaction, { entry, itemId: id });
    });
    this.device.deviceLoader.queueChange();
    return { type: 'saved', ownSound };
  }

  async saveSoundFile(id: string, file: SpeechFile): Promise<void> {
    const { deviceData, deviceLoader } = this.device;
    const { database } = await deviceLoader.whenOpen();
    database.transaction(transaction => replaceSoundFile(transaction, id, file));
    deviceData.notify('ownSoundChanged');
  }

  async removeOwnSound(id: string, signal: AbortSignal): Promise<void> {
    const { database } = await this.openStores(signal);
    const change = { type: 'deleteOwnSound' as const, request: { id } };
    const entry = { id: this.device.ids.createId(), change };
    database.transaction(transaction => {
      const ownSounds = readOwnSounds(transaction).filter(ownSound => ownSound.id !== id);
      writeOwnSounds(transaction, ownSounds);
      takeSoundFromTasks(transaction, id);
      queueChange(transaction, { entry, itemId: id });
    });
    this.device.deviceLoader.queueChange();
  }

  async readSoundFile(id: string): Promise<ArrayBuffer | null> {
    const { database } = await this.device.deviceLoader.whenOpen();
    return readSoundFileBytes(database, id);
  }

  private async openStores(signal: AbortSignal): Promise<DeviceStores> {
    const { deviceLoader } = this.device;
    const copied = await deviceLoader.whenCopied(signal);
    const stores = hasOwnSounds(copied) ? copied : await deviceLoader.whenLoaded(signal);

    if (!hasOwnSounds(stores)) {
      throw new Error('This device has no copy of your own sounds yet');
    }

    return stores;
  }
}

function hasOwnSounds({ database }: Pick<DeviceStores, 'database'>): boolean {
  return readLoads(database).some(load => load.hasOwnSounds);
}
