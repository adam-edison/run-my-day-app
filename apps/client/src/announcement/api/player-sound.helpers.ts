import type { PlannedSound } from '@run-my-day/core/announcement';

import type { SoundSource } from '../announcement.domain';

export const DEFAULT_SOUND_KEY = 'default';
export const MILLISECONDS_PER_SECOND = 1000;
export const SAME_START_MILLISECONDS = 20;

export function toMilliseconds(seconds: number): number {
  return seconds * MILLISECONDS_PER_SECOND;
}

export function toBufferKey({ sound, text }: SoundSource): string {
  return sound === 'speech' ? `speech:${text}` : DEFAULT_SOUND_KEY;
}

export function isSameSound(before: PlannedSound, after: PlannedSound): boolean {
  const [keyBefore, keyAfter] = [before, after].map(toBufferKey);
  const movedMilliseconds = Math.abs(before.startsAt - after.startsAt);
  return keyBefore === keyAfter && movedMilliseconds < SAME_START_MILLISECONDS;
}
