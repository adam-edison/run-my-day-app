import { findDefaultSound } from '@run-my-day/core/announcement';

import type {
  ChosenSound,
  DefaultSoundChoice,
  OwnSound,
  TestSentence,
} from './default-sound.domain';

export const firstDefaultSound = toAppSound('correct');

export const testSentence: TestSentence = {
  type: 'testSentence',
  address: '/sounds/voice-volume.wav',
};

export function toAppSound(name: DefaultSoundChoice['sound']): ChosenSound {
  const { address, milliseconds } = findDefaultSound(name);
  return { type: 'app', address, milliseconds };
}

export function toDeviceSound({ id, milliseconds }: OwnSound): ChosenSound {
  return { type: 'own', id, milliseconds };
}

export function toChosenSound({ sound, ownSound }: DefaultSoundChoice): ChosenSound {
  return ownSound?.isUsed ? toDeviceSound(ownSound) : toAppSound(sound);
}
