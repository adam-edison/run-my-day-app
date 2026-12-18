import type { SaveNote } from '@run-my-day/core/routine-run';

export function toSaveNoteText({ stepTitle, reason }: SaveNote): string {
  if (reason === 'deleted') {
    return `“${stepTitle}” was not saved, because it or its task was deleted.`;
  }

  if (reason === 'taskEnded') {
    return `“${stepTitle}” was not saved, because its task is Done, Canceled, or Archived.`;
  }

  if (reason === 'unconfirmed') {
    return `“${stepTitle}” may not be saved, because the app could not reach the server.`;
  }

  return `“${stepTitle}” was not saved, because the server refused it.`;
}
