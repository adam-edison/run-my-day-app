import type { RunMessage, SaveNote } from '@run-my-day/core/routine-run';

export function toRunMessageText(message: RunMessage): string {
  if (message.type === 'runEnded') {
    const { routineName, outcome, waitingName } = message;
    return `${routineName} ${outcome}. ${waitingName} is waiting.`;
  }

  if (message.type === 'nothingPlays') {
    return `No task in ${message.routineName} plays now.`;
  }

  return message.type === 'notFound'
    ? 'This routine could not be found.'
    : 'The routine could not be loaded.';
}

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
