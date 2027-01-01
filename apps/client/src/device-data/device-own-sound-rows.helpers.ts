import { type OwnSound, toOrderedOwnSounds } from '@run-my-day/core/own-sound';
import type { SpeechFile } from '@run-my-day/core/speech-preparation';
import { withoutOwnSounds } from '@run-my-day/core/task';
import { and, asc, eq, notInArray } from 'drizzle-orm';

import type { ListedOwnSound } from '../own-sound/own-sound.domain';
import type { DeviceDatabase, DeviceTransaction } from './device-data.domain';
import {
  deviceSound,
  deviceSoundFile,
  deviceSoundFilePart,
  deviceTask,
} from './device-data.schema';
import { readTaskRows } from './device-store-rows.helpers';
import { fromSoundParts, toSoundParts } from './sound-parts.helpers';

export function readOwnSounds(database: DeviceDatabase | DeviceTransaction): OwnSound[] {
  const byPosition = asc(deviceSound.position);
  const rows = database.select().from(deviceSound).orderBy(byPosition).all();
  return rows.map(row => row.sound);
}

export function readListedOwnSounds(database: DeviceDatabase): ListedOwnSound[] {
  const files = database.select().from(deviceSoundFile).all();
  return readOwnSounds(database).map(ownSound => {
    const file = files.find(({ id }) => id === ownSound.id);
    return { ...ownSound, fileMilliseconds: file?.milliseconds ?? null };
  });
}

export function writeOwnSounds(transaction: DeviceTransaction, ownSounds: OwnSound[]): void {
  transaction.delete(deviceSound).run();
  toOrderedOwnSounds(ownSounds).forEach((sound, position) =>
    transaction.insert(deviceSound).values({ id: sound.id, position, sound }).run()
  );
  const ids = ownSounds.map(({ id }) => id);
  const isFileGone = notInArray(deviceSoundFile.id, ids);
  const isPartGone = notInArray(deviceSoundFilePart.soundId, ids);
  transaction.delete(deviceSoundFile).where(isFileGone).run();
  transaction.delete(deviceSoundFilePart).where(isPartGone).run();
}

export function replaceSoundFile(
  transaction: DeviceTransaction,
  id: string,
  { milliseconds, bytes }: SpeechFile
): void {
  const isFile = eq(deviceSoundFile.id, id);
  const isPart = eq(deviceSoundFilePart.soundId, id);
  transaction.delete(deviceSoundFile).where(isFile).run();
  transaction.delete(deviceSoundFilePart).where(isPart).run();
  transaction.insert(deviceSoundFile).values({ id, milliseconds }).run();
  toSoundParts(bytes).forEach((part, position) =>
    transaction.insert(deviceSoundFilePart).values({ soundId: id, position, bytes: part }).run()
  );
}

export function readSoundFileBytes(database: DeviceDatabase, id: string): ArrayBuffer | null {
  const { position, soundId } = deviceSoundFilePart;
  const isOfSound = eq(soundId, id);
  const places = database
    .select({ position })
    .from(deviceSoundFilePart)
    .where(isOfSound)
    .orderBy(position)
    .all();
  const parts = places.flatMap(place => {
    const isPlace = eq(position, place.position);
    const isPart = and(isOfSound, isPlace);
    return database.select().from(deviceSoundFilePart).where(isPart).all();
  });
  const bytes = parts.map(part => part.bytes);
  return bytes.length === 0 ? null : fromSoundParts(bytes);
}

export function takeSoundFromTasks(transaction: DeviceTransaction, ownSoundId: string): void {
  for (const { id, task } of readTaskRows(transaction)) {
    const isPlaying = task.steps.some(({ startSounds = [] }) =>
      startSounds.some(sound => sound.type === 'ownSound' && sound.ownSoundId === ownSoundId)
    );

    if (isPlaying) {
      const steps = task.steps.map(({ startSounds, ...step }) =>
        startSounds === undefined
          ? step
          : { ...step, startSounds: withoutOwnSounds(startSounds, [ownSoundId]) }
      );
      const matchesTask = eq(deviceTask.id, id);
      transaction
        .update(deviceTask)
        .set({ task: { ...task, steps } })
        .where(matchesTask)
        .run();
    }
  }
}
