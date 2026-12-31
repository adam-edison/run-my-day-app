import type { Block, BlockEntry, UpdateBlockRequest } from '../block/block.domain';
import { toChangedFields } from '../change/item-changes.helpers';
import { rebaseDrafts } from '../editor/draft-rebase.helpers';
import type { EditorDrafts } from '../editor/editor.domain';
import {
  applyListDraftChange,
  hasListDraftChange,
  withTypedName,
  toListDraftChange,
  toListSaveRequest,
} from '../editor/list-draft-changes.helpers';
import type { BlockDraft, BlockDraftChange, BlockEntryDraft } from './block-editor.domain';

export function toBlockDraft({ name, bufferMinutes, isRepeating, entries }: Block): BlockDraft {
  const drafts = entries.map(({ id, ...content }) => ({ key: id, ...content }));
  return { name, bufferMinutes, isRepeating, entries: drafts };
}

export function toBlockDraftChange(before: BlockDraft, after: BlockDraft): BlockDraftChange {
  const listChange = toListDraftChange(before, after);
  const settingsBefore = toSettings(before);
  const settingsAfter = toSettings(after);
  const settings = toChangedFields(settingsBefore, settingsAfter);
  return { ...listChange, ...settings };
}

export function applyBlockDraftChange(draft: BlockDraft, change: BlockDraftChange): BlockDraft {
  const { bufferMinutes = draft.bufferMinutes, isRepeating = draft.isRepeating } = change;
  return { ...applyListDraftChange(draft, change), bufferMinutes, isRepeating };
}

export function mergeBlockDrafts(
  base: BlockDraft,
  own: BlockDraft,
  latest: BlockDraft
): BlockDraft {
  const ownChange = toBlockDraftChange(base, own);
  return applyBlockDraftChange(latest, ownChange);
}

export function rebaseBlockDrafts(
  drafts: EditorDrafts<BlockDraft>,
  saved: BlockDraft
): EditorDrafts<BlockDraft> {
  const latest = withTypedName(saved, drafts.savedDraft);
  return rebaseDrafts(drafts, latest, mergeBlockDrafts);
}

export function hasUnsentBlockChange({
  savedDraft,
  sentDraft,
  draft,
}: EditorDrafts<BlockDraft>): boolean {
  const change = toBlockDraftChange(savedDraft, draft);
  const { bufferMinutes, isRepeating } = change;
  const hasSettings = bufferMinutes !== undefined || isRepeating !== undefined;
  return sentDraft !== null || hasListDraftChange(change) || hasSettings;
}

export function toBlockSaveRequest(
  id: string,
  drafts: EditorDrafts<BlockDraft>
): UpdateBlockRequest {
  const { savedDraft, sentDraft, draft } = drafts;
  const { bufferMinutes, isRepeating } = toBlockDraftChange(savedDraft, sentDraft ?? draft);
  return {
    ...toListSaveRequest(id, drafts, toBlockEntry),
    ...(bufferMinutes === undefined ? {} : { bufferMinutes }),
    ...(isRepeating === undefined ? {} : { isRepeating }),
  };
}

function toSettings({ bufferMinutes, isRepeating }: BlockDraft) {
  return { bufferMinutes, isRepeating };
}

function toBlockEntry({ key, ...content }: BlockEntryDraft): BlockEntry {
  return { id: key, ...content };
}
