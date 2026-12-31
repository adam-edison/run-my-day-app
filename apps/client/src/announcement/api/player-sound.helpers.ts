import type { PlannedSound } from '@run-my-day/core/announcement';

import type { QueuedSound, SoundSource } from '../announcement.domain';

export const DEFAULT_SOUND: SoundSource = { sound: 'default', text: '' };
export const MILLISECONDS_PER_SECOND = 1000;
const SAME_START_MILLISECONDS = 20;

export function toBufferKey({ sound, text }: SoundSource): string {
  return sound === 'speech' ? `speech:${text}` : 'default';
}

export function isSameSound(before: PlannedSound, after: PlannedSound): boolean {
  const [keyBefore, keyAfter] = [before, after].map(toBufferKey);
  const movedMilliseconds = Math.abs(before.startsAt - after.startsAt);
  return keyBefore === keyAfter && movedMilliseconds < SAME_START_MILLISECONDS;
}

export function toQueuedSound(planned: PlannedSound): QueuedSound {
  return { planned, source: null, startsAt: 0, endsAt: 0, clockOffset: 0 };
}

export function listWaiting(queue: ReadonlyMap<string, QueuedSound>): QueuedSound[] {
  const waiting = [...queue.values()].filter(({ source }) => source === null);
  return waiting.sort((one, other) => one.planned.startsAt - other.planned.startsAt);
}
