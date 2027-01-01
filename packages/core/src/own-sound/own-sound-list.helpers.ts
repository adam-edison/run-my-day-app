import { toFileTitle } from '../music-library/track-title.helpers';
import type { StartSoundSettings } from '../task/start-sound.domain';
import {
  createOwnSoundRequestSchema,
  type OwnSound,
  type SoundFileNames,
} from './own-sound.domain';

const nameOrder = new Intl.Collator();

export function toOrderedOwnSounds(ownSounds: OwnSound[]): OwnSound[] {
  return [...ownSounds].sort(
    (first, second) =>
      nameOrder.compare(first.name, second.name) ||
      nameOrder.compare(first.createdAt, second.createdAt) ||
      nameOrder.compare(first.id, second.id)
  );
}

export function toOwnSoundName({ title, fileName }: SoundFileNames): string {
  const readTitle = createOwnSoundRequestSchema.shape.name.safeParse(title);

  if (readTitle.success) {
    return readTitle.data;
  }

  const name = toFileTitle(fileName);
  return name === '' ? fileName : name;
}

export function countStepsWithOwnSound(steps: StartSoundSettings[], ownSoundId: string): number {
  return steps.filter(({ startSounds = [] }) =>
    startSounds.some(sound => sound.type === 'ownSound' && sound.ownSoundId === ownSoundId)
  ).length;
}
