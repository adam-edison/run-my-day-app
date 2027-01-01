import {
  type RunMessage,
  type RunSource,
  type SaveNote,
  type StoppedStep,
  toSpokenDuration,
} from '@run-my-day/core/routine-run';
import { formatEstimate } from '@run-my-day/core/task';

const LONGEST_NAME = 30;
const SECONDS_PER_MINUTE = 60;

export function toRunMessageText(message: RunMessage): string {
  if (message.type === 'runEnded') {
    const { name, outcome, waitingName } = message;
    return `${toShortName(name)} ${outcome}. ${toShortName(waitingName)} is waiting.`;
  }

  if (message.type === 'stepStopped') {
    const { stepTitle, playedSeconds } = message;
    const stopText = `Stopped "${toShortName(stepTitle)}" after ${formatEstimate(playedSeconds)}`;
    return [stopText, ...toTimeLeftTexts(message)].join(', ');
  }

  if (message.type === 'nothingPlays') {
    const name = toShortName(message.name);
    return toNothingPlaysText(message.sourceType, name);
  }

  if (message.type === 'overbooked') {
    const lengthText = toSpokenDuration(message.overMinutes * SECONDS_PER_MINUTE);
    return `${toShortName(message.name)} is overbooked by ${lengthText}.`;
  }

  if (message.type === 'unmatched') {
    return `There is no block for the '${toShortName(message.title)}' calendar event.`;
  }

  if (message.type === 'overlapping') {
    return `The '${toShortName(message.title)}' calendar event overlaps with Sleep.`;
  }

  return message.type === 'notFound'
    ? `The ${message.sourceType} you started could not be found.`
    : `The ${message.sourceType} you started could not be loaded.`;
}

export function toTimeLeftTexts({ leftSeconds }: Pick<StoppedStep, 'leftSeconds'>): string[] {
  return leftSeconds === 0 ? [] : [`${formatEstimate(leftSeconds)} left`];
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
