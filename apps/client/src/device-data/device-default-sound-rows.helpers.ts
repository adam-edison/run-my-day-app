import {
  type DefaultSoundSettings,
  type SaveDefaultSoundRequest,
  toDefaultSoundSettings,
} from '@run-my-day/core/announcement';
import { eq } from 'drizzle-orm';

import type { NewOwnSound, OwnSound } from '../announcement/default-sound.domain';
import type { DeviceDatabase, DeviceTransaction } from './device-data.domain';
import { deviceDefaultSound, deviceOwnSound, deviceOwnSoundPart } from './device-data.schema';

const PART_BYTES = 50_000;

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
  return database.select().from(deviceOwnSound).get() ?? null;
}

export function readOwnSoundBytes(database: DeviceDatabase, id: string): ArrayBuffer | null {
  if (readOwnSound(database)?.id !== id) {
    return null;
  }

  const { position } = deviceOwnSoundPart;
  const places = database.select({ position }).from(deviceOwnSoundPart).orderBy(position).all();
  const parts = places.flatMap(place => {
    const isPart = eq(position, place.position);
    return database.select().from(deviceOwnSoundPart).where(isPart).all();
  });
  const bytes = parts.flatMap(part => [...part.bytes]);
  return new Uint8Array(bytes).buffer;
}

export function replaceOwnSound(database: DeviceDatabase, id: string, sound: NewOwnSound): void {
  const { name, milliseconds } = sound;
  database.transaction(transaction => {
    transaction.delete(deviceOwnSound).run();
    transaction.delete(deviceOwnSoundPart).run();
    transaction.insert(deviceOwnSound).values({ id, name, milliseconds, isUsed: true }).run();

    for (let start = 0; start < sound.bytes.byteLength; start += PART_BYTES) {
      const part = sound.bytes.slice(start, start + PART_BYTES);
      const bytes = new Uint8Array(part);
      transaction.insert(deviceOwnSoundPart).values({ bytes }).run();
    }
  });
}

export function markOwnSound(database: DeviceDatabase | DeviceTransaction, isUsed: boolean): void {
  database.update(deviceOwnSound).set({ isUsed }).run();
}
