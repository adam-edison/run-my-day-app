import {
  type BlockRejection,
  maxBufferMinutes,
  toNameTakenMessage,
  type ViewLimit,
} from '@run-my-day/core/block';
import type { BlockArchiveChange, BlockProblem } from '@run-my-day/core/block-editor';
import { type BlockOutlook, toOverText } from '@run-my-day/core/block-screen';
import type { NameCaptureRejection } from '@run-my-day/core/name-capture';
import { toCountText } from '@run-my-day/core/task';

const SAVE_ERRORS: Record<NameCaptureRejection, string> = {
  invalidName: 'The server rejected this name. Edit it and try again.',
  unauthorized: 'Your session has expired. Sign out and sign in again to add this block.',
  forbidden: 'You do not have permission to add blocks.',
};

export function toBlockSaveError(rejection: NameCaptureRejection | null): string | null {
  return rejection === null ? null : SAVE_ERRORS[rejection];
}

export const BLOCK_UNCONFIRMED_MESSAGE = 'The block was not added. Try again.';

const NAME_TAKEN_ELSEWHERE = 'You already have a block with this name.';

const EDITOR_ERRORS: Record<BlockRejection, string> = {
  invalidBlock: 'The server rejected this change. Edit the block to save again.',
  nameTaken: NAME_TAKEN_ELSEWHERE,
  unauthorized: 'Your session has expired. Sign out and sign in again to change this block.',
  forbidden: 'You do not have permission to change this block.',
  notFound: 'This block could not be found.',
  blockLocked: 'This block was archived elsewhere. Your changes are not saved.',
};

const UNCONFIRMED_CHANGES: Record<BlockArchiveChange, string> = {
  archive: 'The block was not archived. Try again.',
  restore: 'The block was not restored. Try again.',
};

export function toBlockEditorError(
  problem: BlockProblem | null,
  unconfirmedChange: BlockArchiveChange | null
): string | null {
  if (problem === null) {
    return unconfirmedChange === null ? null : UNCONFIRMED_CHANGES[unconfirmedChange];
  }

  return problem.takenName === undefined
    ? EDITOR_ERRORS[problem.rejection]
    : toNameTakenMessage(problem.takenName);
}

export function isBlockRejection(refusal: string): refusal is BlockRejection {
  return Object.hasOwn(EDITOR_ERRORS, refusal);
}

export function toArchiveNotice(name: string, change: BlockArchiveChange): string {
  return `${name} is ${change === 'archive' ? 'archived' : 'restored'}.`;
}

export function toBlockCountText(count: number): string {
  return toCountText(count, 'block');
}

export function toFoundBlocksText(foundCount: number, blockCount: number): string {
  return `${foundCount} of ${toBlockCountText(blockCount)}`;
}

export function toBlockRowLabel(name: string, { nextText, overMinutes }: BlockOutlook): string {
  const overText = overMinutes > 0 ? toOverText(overMinutes) : null;
  return [name, nextText, overText].filter(part => part !== null).join(', ');
}

export const NO_EVENT_TEXT = 'No event in your calendar';

export function toPlannedText({ workText, lengthText }: BlockOutlook): string {
  return lengthText === null ? workText : `${workText} of ${lengthText}`;
}

export const BUFFER_ERROR = `Use a number from 0 to ${maxBufferMinutes}.`;

export const LIMIT_ERROR = 'Use a whole number of at least 1.';

const LIMIT_NOUNS: Record<ViewLimit['unit'], [string, string]> = {
  tasks: ['task', 'tasks'],
  steps: ['step', 'steps'],
  minutes: ['min', 'min'],
};

export function toLimitUnitText({ unit, count }: ViewLimit): string {
  const [one, many] = LIMIT_NOUNS[unit];
  return `${count === 1 ? one : many} each time`;
}
