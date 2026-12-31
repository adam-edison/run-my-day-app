import { assertEvent } from 'xstate';

import { type BlockIdRequest, blockNameSchema } from '../block/block.domain';
import { settleSentDraft } from '../editor/draft-rebase.helpers';
import { rebaseBlockDrafts, toBlockDraft, toBlockSaveRequest } from './block-draft.helpers';
import type { BlockDraft, BlockEditorPieceInput } from './block-editor.domain';

export function readBlockIdRequest({ context }: BlockEditorPieceInput): BlockIdRequest {
  return { id: context.blockId };
}

export function isNameInvalid({ name }: BlockDraft): boolean {
  return !blockNameSchema.safeParse(name).success;
}

export function toLoadedContents({ event }: BlockEditorPieceInput) {
  assertEvent(event, 'loaded');
  const draft = toBlockDraft(event.block);
  return { draft, savedDraft: draft, isArchived: event.block.isArchived };
}

export function toDraftContents({ event }: BlockEditorPieceInput) {
  assertEvent(event, 'draftChanged');
  const { draft } = event;
  const nameContents = toNameContents(draft);
  return { draft, ...nameContents, problem: null, unconfirmedChange: null, retryCount: 0 };
}

export function toRefusalContents({ event }: BlockEditorPieceInput) {
  assertEvent(event, ['loadRefused', 'saveRefused', 'archiveRefused']);
  const { problem } = event;
  return event.type === 'saveRefused' ? { problem, sentDraft: null } : { problem };
}

export function toFinishedContents({ event }: BlockEditorPieceInput) {
  assertEvent(event, 'archiveSaved');
  return { isArchived: event.change === 'archive', finishedChange: event.change };
}

export function toUnconfirmedContents({ event }: BlockEditorPieceInput) {
  assertEvent(event, 'archiveUnconfirmed');
  return { unconfirmedChange: event.change };
}

export function toSaveRequest({ context }: BlockEditorPieceInput) {
  return toBlockSaveRequest(context.blockId, context);
}

export function toSavedContents({ context, event }: BlockEditorPieceInput) {
  assertEvent(event, 'saved');
  const { heldBlock } = context;
  const saved = toBlockDraft(event.block);
  const rebased = heldBlock === null ? rebaseBlockDrafts(context, saved) : context;
  return {
    ...settleSentDraft(rebased),
    heldBlock: heldBlock === null ? null : event.block,
    retryCount: 0,
    problem: null,
  };
}

export function toRefreshedContents({ context, event }: BlockEditorPieceInput) {
  assertEvent(event, 'itemRefreshed');
  const { block } = event;
  const saved = toBlockDraft(block);
  const drafts = rebaseBlockDrafts(context, saved);
  const nameContents = toNameContents(drafts.draft);
  return { ...drafts, ...nameContents, isArchived: block.isArchived, heldBlock: null };
}

export function toHeldContents({ event }: BlockEditorPieceInput) {
  assertEvent(event, 'itemRefreshed');
  return { heldBlock: event.block };
}

export function toHeldRefreshEvent({ context }: BlockEditorPieceInput) {
  if (context.heldBlock === null) {
    throw new Error('Only a refresh that waited can be shown.');
  }

  return { type: 'itemRefreshed' as const, block: context.heldBlock };
}

function toNameContents({ name }: BlockDraft) {
  const parsed = blockNameSchema.safeParse(name);
  return { nameError: parsed.error?.issues[0]?.message ?? null };
}
