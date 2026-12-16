import type { SaveNote } from '@run-my-day/core/routine-run';

export function toSaveNoteText({ stepTitle, reason }: SaveNote): string {
  if (reason === 'deleted') {
    return `“${stepTitle}” was not saved, because it was deleted.`;
  }

  if (reason === 'taskEnded') {
    return `“${stepTitle}” was not saved, because its task is Done or Canceled.`;
  }

  return `“${stepTitle}” was not saved.`;
}
