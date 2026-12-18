import type { Repeat } from './repeat.domain';

export function toRemovedRepeatChange(previous: Repeat | null, saved: Repeat | null) {
  if (saved !== null) {
    return { removedRepeat: null };
  }

  return previous === null ? {} : { removedRepeat: previous };
}

export function toRepeatBeforeEdit(current: Repeat | null, removedRepeats: Repeat[]) {
  const [removedRepeat = null] = removedRepeats;
  return current ?? removedRepeat;
}
