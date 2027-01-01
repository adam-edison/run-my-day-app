import { toBlockAnnouncements } from '../block/block-announcements.helpers';
import type {
  Block,
  BlockAnnouncements,
  BlockEntry,
  UpdateBlockRequest,
} from '../block/block.domain';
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
import type {
  BlockDraft,
  BlockDraftChange,
  BlockEntryDraft,
  BlockSettings,
} from './block-editor.domain';

export function toBlockDraft(block: Block): BlockDraft {
  const drafts = block.entries.map(({ id, ...content }) => ({ key: id, ...content }));
  return { name: block.name, ...toSettings(block), entries: drafts };
}

export function toBlockDraftChange(before: BlockDraft, after: BlockDraft): BlockDraftChange {
  const listChange = toListDraftChange(before, after);
  return { ...listChange, ...toSettingsChange(before, after) };
}

export function applyBlockDraftChange(draft: BlockDraft, change: BlockDraftChange): BlockDraft {
  return { ...applyListDraftChange(draft, change), ...toSettings({ ...draft, ...change }) };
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
  const settings = toSettingsChange(savedDraft, draft);
  const hasSettings = Object.keys(settings).length > 0;
  return sentDraft !== null || hasListDraftChange(change) || hasSettings;
}

export function toBlockSaveRequest(
  id: string,
  drafts: EditorDrafts<BlockDraft>
): UpdateBlockRequest {
  const { savedDraft, sentDraft, draft } = drafts;
  return {
    ...toListSaveRequest(id, drafts, toBlockEntry),
    ...toSettingsChange(savedDraft, sentDraft ?? draft),
  };
}

function toSettingsChange(before: BlockDraft, after: BlockDraft): Partial<BlockSettings> {
  const settingsBefore = toSettings(before);
  const settingsAfter = toSettings(after);
  return toChangedFields(settingsBefore, settingsAfter);
}

function toSettings({
  bufferMinutes,
  isRepeating,
  ...announcements
}: Pick<Block, 'bufferMinutes' | 'isRepeating'> & BlockAnnouncements): BlockSettings {
  return { bufferMinutes, isRepeating, ...toBlockAnnouncements(announcements) };
}

function toBlockEntry({ key, ...content }: BlockEntryDraft): BlockEntry {
  return { id: key, ...content };
}
