import type { OwnSoundRejection } from '@run-my-day/core/own-sound';
import { toCountText } from '@run-my-day/core/task';

import type { RemovedSound } from './own-sound-page.domain';

const RENAME_PROBLEMS: Record<OwnSoundRejection, string> = {
  invalidName: 'Enter a name.',
  notFound: 'You removed this sound on another device.',
  unauthorized: 'Your session has expired. Sign out and sign in again to rename this sound.',
  forbidden: 'You do not have permission to rename this sound.',
};

export const SOUND_NOT_SAVED = 'The sound was not saved. Try again.';

export const SOUND_NOT_REMOVED = 'The sound was not removed. Try again.';

export function toRenameProblemText(rejection: OwnSoundRejection): string {
  return RENAME_PROBLEMS[rejection];
}

export function toRemoveTitle(removed: RemovedSound | null): string {
  return `Remove the sound "${removed?.ownSound.name ?? ''}"?`;
}

export function toRemoveDetail(removed: RemovedSound | null): string | undefined {
  if (removed === null) {
    return undefined;
  }

  const { ownSound, stepCount } = removed;
  const steps =
    stepCount === 0 ? [] : [`You also remove it from ${toCountText(stepCount, 'step')}.`];
  const file = ownSound.fileMilliseconds === null ? [] : ['Your file stays on the device.'];
  const sentences = [...steps, ...file];
  return sentences.length === 0 ? undefined : sentences.join(' ');
}
