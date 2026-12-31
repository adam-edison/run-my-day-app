import type { EntryListChanges, Identified } from '../change/item-changes.domain';
import {
  applyEntryListChanges,
  hasItemChanges,
  isOrderChanged,
  toIds,
  toItemChanges,
  toItemOrder,
} from '../change/item-changes.helpers';
import type { StartSound, StartSoundChanges, StartSoundSettings } from './start-sound.domain';

export function toStepAnnouncement(stepId: string): StartSound {
  return { id: stepId, type: 'announcement' };
}

export function toStartSounds({ id, startSounds }: StartSoundSettings & Identified): StartSound[] {
  const announcement = toStepAnnouncement(id);
  return startSounds === undefined
    ? [announcement]
    : startSounds.map(sound => (sound.type === 'announcement' ? announcement : sound));
}

export function isSpoken({ startSounds }: StartSoundSettings): boolean {
  return startSounds === undefined || startSounds.some(({ type }) => type === 'announcement');
}

export function toStartSoundChanges(before: StartSound[], after: StartSound[]): StartSoundChanges {
  const { added, deletedIds } = toItemChanges(before, after);
  const beforeIds = toIds(before);
  const afterIds = toIds(after);
  const order = toItemOrder(beforeIds, afterIds);
  return isOrderChanged(order, beforeIds) ? { added, deletedIds, order } : { added, deletedIds };
}

export function hasStartSoundChanges({
  added,
  deletedIds,
  order,
}: EntryListChanges<Identified>): boolean {
  return hasItemChanges({ added, changed: [], deletedIds }) || order !== undefined;
}

export function withStartSoundChanges<Step extends StartSoundSettings & Identified>(
  step: Step,
  changes: StartSoundChanges
): Step {
  const saved = toStartSounds(step);
  return { ...step, startSounds: applyEntryListChanges(saved, changes) };
}

export function toCopiedStartSounds(
  { startSounds }: StartSoundSettings,
  newStepId: string,
  toId: () => string
): StartSoundSettings {
  const copied = startSounds?.map(sound =>
    sound.type === 'announcement' ? toStepAnnouncement(newStepId) : { ...sound, id: toId() }
  );
  return copied === undefined ? {} : { startSounds: copied };
}

export function withoutOwnSounds(startSounds: StartSound[], ownSoundIds: string[]): StartSound[] {
  return startSounds.filter(
    sound => sound.type !== 'ownSound' || !ownSoundIds.includes(sound.ownSoundId)
  );
}
