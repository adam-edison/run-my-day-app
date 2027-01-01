import { ANNOUNCEMENT_GAP_MILLISECONDS, type PlannedSound } from '@run-my-day/core/announcement';

import type { QueuedSound, SoundSource } from '../announcement.domain';

export const MILLISECONDS_PER_SECOND = 1000;

export const GAP_SECONDS = ANNOUNCEMENT_GAP_MILLISECONDS / MILLISECONDS_PER_SECOND;
export const LATEST_SOUND_MILLISECONDS = 5000;
const SAME_START_MILLISECONDS = 20;

export function toBufferKey(source: SoundSource): string {
  if (source.type === 'speech') {
    return `speech:${source.text}`;
  }

  return source.type === 'own' ? `own:${source.id}` : `app:${source.address}`;
}

export function toSpeechSources(planned: PlannedSound[]): SoundSource[] {
  const speech = planned.filter(({ sound }) => sound === 'speech');
  return speech.map(({ text }) => ({ type: 'speech', text }));
}

export function isSameSound(before: PlannedSound, after: PlannedSound): boolean {
  const isSameText = before.sound === 'default' || before.text === after.text;
  const movedMilliseconds = Math.abs(before.startsAt - after.startsAt);
  return before.sound === after.sound && isSameText && movedMilliseconds < SAME_START_MILLISECONDS;
}

export function toQueuedSound(planned: PlannedSound): QueuedSound {
  return { planned, source: null, startsAt: 0, endsAt: 0, clockOffset: 0 };
}
