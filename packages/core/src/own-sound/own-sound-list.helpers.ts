import { toShownTitle } from '../music-library/track-title.helpers';
import type { StartSoundSettings } from '../task/start-sound.domain';
import type { OwnSound } from './own-sound.domain';

const nameOrder = new Intl.Collator();

export function toOrderedOwnSounds(ownSounds: OwnSound[]): OwnSound[] {
  return [...ownSounds].sort(
    (first, second) =>
      nameOrder.compare(first.name, second.name) ||
      nameOrder.compare(first.createdAt, second.createdAt) ||
      nameOrder.compare(first.id, second.id)
  );
}

export function toOwnSoundName(fileName: string): string {
  const name = toShownTitle({ title: null, path: fileName });
  return name === '' ? fileName : name;
}

export function countStepsWithOwnSound(steps: StartSoundSettings[], ownSoundId: string): number {
  return steps.filter(({ startSounds = [] }) =>
    startSounds.some(sound => sound.type === 'ownSound' && sound.ownSoundId === ownSoundId)
  ).length;
}
