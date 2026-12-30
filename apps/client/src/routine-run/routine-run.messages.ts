import type { RunMessage, RunSource, SaveNote } from '@run-my-day/core/routine-run';
import { formatEstimate } from '@run-my-day/core/task';
import type { TooLongStep } from '@run-my-day/core/task-view';

const LONGEST_NAME = 30;

export function toRunMessageText(message: RunMessage): string {
  if (message.type === 'runEnded') {
    const { name, outcome, waitingName } = message;
    return `${toShortName(name)} ${outcome}. ${toShortName(waitingName)} is waiting.`;
  }

  if (message.type === 'nothingPlays') {
    const name = toShortName(message.name);
    return toNothingPlaysText(message.sourceType, name);
  }

  if (message.type === 'stepsTooLong') {
    return toStepsTooLongText(message.steps);
  }

  return message.type === 'notFound'
    ? `The ${message.sourceType} you started could not be found.`
    : `The ${message.sourceType} you started could not be loaded.`;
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

function toStepsTooLongText(steps: TooLongStep[]): string {
  const [step] = steps;

  if (step === undefined || steps.length > 1) {
    return `Skipped ${steps.length} steps that are too long`;
  }

  const { stepTitle, estimateSeconds, limitSeconds } = step;
  const name = toShortName(stepTitle);
  const limit = formatEstimate(limitSeconds);
  return `Skipped "${name}": ${formatEstimate(estimateSeconds)}, limit ${limit}`;
}

function toNothingPlaysText(sourceType: RunSource['type'], name: string): string {
  if (sourceType === 'step') {
    return `${name} has nothing left to play.`;
  }

  return sourceType === 'task' ? `No step in ${name} plays now.` : `No task in ${name} plays now.`;
}

function toShortName(name: string): string {
  const characters = Array.from(name);
  const start = characters.slice(0, LONGEST_NAME).join('');
  return characters.length > LONGEST_NAME ? `${start.trim()}…` : name;
}
