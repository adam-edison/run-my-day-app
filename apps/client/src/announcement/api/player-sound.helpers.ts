import {
  ANNOUNCEMENT_GAP_MILLISECONDS,
  findDefaultSound,
  type PlannedSound,
  toSoundFileIds,
} from '@run-my-day/core/announcement';

import type { PlacedSound, QueuedSound, SoundSource } from '../announcement.domain';

export const MILLISECONDS_PER_SECOND = 1000;
export const GAP_SECONDS = ANNOUNCEMENT_GAP_MILLISECONDS / MILLISECONDS_PER_SECOND;
export const LATEST_SOUND_MILLISECONDS = 5000;
const SAME_START_MILLISECONDS = 20;

export function toBufferKey(source: SoundSource): string {
  if (source.type === 'speech') {
    return `speech:${source.text}`;
  }

  if (source.type === 'app' || source.type === 'testSentence' || source.type === 'builtInSound') {
    return `app:${toAppAddress(source)}`;
  }

  if (source.type === 'ownSound' || source.type === 'track') {
    const [fileId] = toSoundFileIds(source);
    return `file:${fileId}`;
  }

  return source.type === 'own' ? `own:${source.id}` : source.type;
}

export function toAppAddress(
  source: Extract<SoundSource, { type: 'app' | 'testSentence' | 'builtInSound' }>
): string {
  return source.type === 'builtInSound' ? findDefaultSound(source.name).address : source.address;
}

export function toSources(planned: PlannedSound[]): SoundSource[] {
  return planned.flatMap(({ sound }) => (sound.type === 'default' ? [] : [sound]));
}

export function isSameSound(before: PlannedSound, after: PlannedSound): boolean {
  const isSameFile = JSON.stringify(before.sound) === JSON.stringify(after.sound);
  const movedMilliseconds = Math.abs(before.startsAt - after.startsAt);
  return isSameFile && movedMilliseconds < SAME_START_MILLISECONDS;
}

export function toQueuedSound(planned: PlannedSound): QueuedSound {
  const place = { source: null, listKey: planned.listKey, startsAt: 0, endsAt: 0 };
  return { ...place, planned, isSkipped: false, clockOffset: 0 };
}

export function toFreeAt(sounds: PlacedSound[], listKey: string | null): number {
  const placed = sounds.filter(({ source }) => source !== null);
  const freeTimes = placed.map(other => {
    const isSameList = listKey !== null && other.listKey === listKey;
    return other.endsAt + (isSameList ? 0 : GAP_SECONDS);
  });
  return Math.max(0, ...freeTimes);
}
