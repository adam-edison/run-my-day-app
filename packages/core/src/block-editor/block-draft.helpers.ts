import type { Block, BlockEntry, UpdateBlockRequest } from '../block/block.domain';
import { isSameValue, toChangedFields } from '../change/item-changes.helpers';
import { rebaseDrafts } from '../editor/draft-rebase.helpers';
import type { EditorDrafts } from '../editor/editor.domain';
import {
  applyListDraftChange,
  hasListDraftChange,
  keepTypedName,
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
  const limits = after.entries.flatMap(entry => {
    const previous = before.entries.find(({ key }) => key === entry.key);
    const isChanged = previous !== undefined && !isSameValue(previous, entry);
    return isChanged && 'limit' in entry ? [{ key: entry.key, limit: entry.limit }] : [];
  });
  return { ...listChange, ...settings, limits };
}

export function applyBlockDraftChange(draft: BlockDraft, change: BlockDraftChange): BlockDraft {
  const { bufferMinutes = draft.bufferMinutes, isRepeating = draft.isRepeating, limits } = change;
  const changed = applyListDraftChange(draft, change);
  const entries = changed.entries.map(entry => {
    const edit = limits.find(({ key }) => key === entry.key);
    return edit !== undefined && 'limit' in entry ? { ...entry, limit: edit.limit } : entry;
  });
  return { name: changed.name, bufferMinutes, isRepeating, entries };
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
  const latest = keepTypedName(saved, drafts.savedDraft);
  return rebaseDrafts(drafts, latest, mergeBlockDrafts);
}

export function hasUnsentBlockChange({
  savedDraft,
  sentDraft,
  draft,
}: EditorDrafts<BlockDraft>): boolean {
  const change = toBlockDraftChange(savedDraft, draft);
  const { bufferMinutes, isRepeating, limits } = change;
  const hasSettings = bufferMinutes !== undefined || isRepeating !== undefined;
  return sentDraft !== null || hasListDraftChange(change) || hasSettings || limits.length > 0;
}

export function toBlockSaveRequest(
  id: string,
  drafts: EditorDrafts<BlockDraft>
): UpdateBlockRequest {
  const { savedDraft, sentDraft, draft } = drafts;
  const { bufferMinutes, isRepeating, limits } = toBlockDraftChange(savedDraft, sentDraft ?? draft);
  const { entryChanges, ...request } = toListSaveRequest(id, drafts, toBlockEntry);
  const changed = limits.map(({ key, limit }) => ({ id: key, limit }));
  const hasEntryChanges = entryChanges !== undefined || changed.length > 0;
  return {
    ...request,
    ...(bufferMinutes === undefined ? {} : { bufferMinutes }),
    ...(isRepeating === undefined ? {} : { isRepeating }),
    ...(hasEntryChanges
      ? { entryChanges: { added: [], deletedIds: [], ...entryChanges, changed } }
      : {}),
  };
}

function toSettings({ bufferMinutes, isRepeating }: BlockDraft) {
  return { bufferMinutes, isRepeating };
}

function toBlockEntry({ key, ...content }: BlockEntryDraft): BlockEntry {
  return { id: key, ...content };
}
