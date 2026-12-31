import {
  type DefaultSoundSettings,
  type SaveDefaultSoundRequest,
  toDefaultSoundSettings,
} from '@run-my-day/core/announcement';
import { eq } from 'drizzle-orm';

import type { NewOwnSound, OwnSound } from '../announcement/default-sound.domain';
import type { DeviceDatabase, DeviceTransaction } from './device-data.domain';
import { deviceDefaultSound, deviceOwnSound } from './device-data.schema';

export function readDefaultSoundSettings(
  database: DeviceDatabase | DeviceTransaction
): DefaultSoundSettings {
  const row = database.select().from(deviceDefaultSound).get();
  return toDefaultSoundSettings(row?.settings);
}

export function writeDefaultSoundSettings(
  transaction: DeviceTransaction,
  settings: DefaultSoundSettings
): void {
  transaction.delete(deviceDefaultSound).run();
  transaction.insert(deviceDefaultSound).values({ settings }).run();
}

export function saveDefaultSoundSettings(
  transaction: DeviceTransaction,
  request: SaveDefaultSoundRequest
): void {
  const before = readDefaultSoundSettings(transaction);
  writeDefaultSoundSettings(transaction, { ...before, ...request });

  if ('sound' in request) {
    markOwnSound(transaction, false);
  }
}

export function readOwnSound(database: DeviceDatabase): OwnSound | null {
  const { id, name, milliseconds, isUsed } = deviceOwnSound;
  const row = database.select({ id, name, milliseconds, isUsed }).from(deviceOwnSound).get();
  return row ?? null;
}

export function readOwnSoundBytes(database: DeviceDatabase, id: string): ArrayBuffer | null {
  const isSound = eq(deviceOwnSound.id, id);
  const { bytes } = deviceOwnSound;
  const row = database.select({ bytes }).from(deviceOwnSound).where(isSound).get();
  return row === undefined ? null : new Uint8Array(row.bytes).buffer;
}

export function replaceOwnSound(database: DeviceDatabase, id: string, sound: NewOwnSound): void {
  const { name, milliseconds } = sound;
  const bytes = new Uint8Array(sound.bytes);
  database.transaction(transaction => {
    transaction.delete(deviceOwnSound).run();
    transaction
      .insert(deviceOwnSound)
      .values({ id, name, milliseconds, isUsed: true, bytes })
      .run();
  });
}

export function markOwnSound(database: DeviceDatabase | DeviceTransaction, isUsed: boolean): void {
  database.update(deviceOwnSound).set({ isUsed }).run();
}
