import { type BlockRejection, maxBufferMinutes, toNameTakenMessage } from '@run-my-day/core/block';
import type {
  BlockArchiveChange,
  BlockEditorState,
  BlockProblem,
  BlockSettings,
} from '@run-my-day/core/block-editor';
import { type BlockOutlook, toOverText } from '@run-my-day/core/block-screen';
import type { NameCaptureRejection } from '@run-my-day/core/name-capture';
import { toCountText } from '@run-my-day/core/task';

import { SAVE_STATUS_TEXTS } from '../form/autosave.messages';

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

export const BLOCK_NOT_FOUND_MESSAGE = 'This block could not be found.';

const EDITOR_ERRORS: Record<BlockRejection, string> = {
  invalidBlock: 'The server rejected this change. Edit the block to save again.',
  nameTaken: NAME_TAKEN_ELSEWHERE,
  unauthorized: 'Your session has expired. Sign out and sign in again to change this block.',
  forbidden: 'You do not have permission to change this block.',
  notFound: BLOCK_NOT_FOUND_MESSAGE,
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

export function toBlockSaveProblem(state: BlockEditorState): string | null {
  const reason = toBlockEditorError(state.problem, state.unconfirmedChange);

  if (state.saveStatus === 'invalid') {
    return 'Not saved. Fix the errors on the block page to save.';
  }

  return state.saveStatus === 'retrying' || state.saveStatus === 'refused'
    ? (reason ?? SAVE_STATUS_TEXTS[state.saveStatus])
    : reason;
}

export function toOverbookedExample(name: string): string {
  return `${name} is overbooked by {minutes over}`;
}

export function toAnnouncementsText(settings: BlockSettings): string {
  const { announcesStart, announcesOverbooked, announcesWarning, announcesEnd } = settings;
  const switches = [announcesStart, announcesOverbooked, announcesWarning, announcesEnd];
  const onCount = switches.filter(isOn => isOn).length;
  return `${onCount} of ${switches.length} announcements`;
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

export function toBlockRowLabel(
  name: string,
  { nextText, overMinutes }: Pick<BlockOutlook, 'nextText' | 'overMinutes'>
): string {
  const overText = overMinutes > 0 ? toOverText(overMinutes) : null;
  return [name, nextText, overText].filter(part => part !== null).join(', ');
}

export function toNextEventText({ nextText, daysRead }: BlockOutlook): string {
  const noEventText =
    daysRead === null ? 'No calendar events yet' : `No event in the next ${daysRead} days`;
  return nextText ?? noEventText;
}

export function toPlannedText({ workText, lengthText }: BlockOutlook): string {
  return lengthText === null ? workText : `${workText} of ${lengthText}`;
}

export const BUFFER_ERROR = `Use a number from 0 to ${maxBufferMinutes}.`;
