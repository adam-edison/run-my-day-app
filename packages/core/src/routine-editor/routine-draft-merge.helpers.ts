import { toChangedFields } from '../change/item-changes.helpers';
import { rebaseDrafts } from '../editor/draft-rebase.helpers';
import type { EditorDrafts } from '../editor/editor.domain';
import {
  applyListDraftChange,
  hasListDraftChange,
  toListDraftChange,
  toListSaveRequest,
  withTypedName,
} from '../editor/list-draft-changes.helpers';
import type { RoutineAnnouncements, UpdateRoutineRequest } from '../routine/routine.domain';
import { isAnnouncementOn } from '../task/announcement-setting.helpers';
import type { EntryDraft, RoutineDraft, RoutineDraftChange } from './routine-editor.domain';

export function toRoutineDraftChange(
  before: RoutineDraft,
  after: RoutineDraft
): RoutineDraftChange {
  const listChange = toListDraftChange(before, after);
  return { ...listChange, ...toAnnouncementChange(before, after) };
}

export function hasRoutineDraftChange(change: RoutineDraftChange): boolean {
  const { announcesStart, announcesEnd } = change;
  return hasListDraftChange(change) || announcesStart !== undefined || announcesEnd !== undefined;
}

export function hasUnsentRoutineChange({
  savedDraft,
  sentDraft,
  draft,
}: EditorDrafts<RoutineDraft>): boolean {
  const change = toRoutineDraftChange(savedDraft, draft);
  return sentDraft !== null || hasRoutineDraftChange(change);
}

export function applyRoutineDraftChange(
  draft: RoutineDraft,
  change: RoutineDraftChange
): RoutineDraft {
  const { announcesStart = draft.announcesStart, announcesEnd = draft.announcesEnd } = change;
  return { ...applyListDraftChange(draft, change), announcesStart, announcesEnd };
}

export function mergeRoutineDrafts(
  base: RoutineDraft,
  own: RoutineDraft,
  latest: RoutineDraft
): RoutineDraft {
  const ownChange = toRoutineDraftChange(base, own);
  return applyRoutineDraftChange(latest, ownChange);
}

export function rebaseRoutineDrafts(
  drafts: EditorDrafts<RoutineDraft>,
  saved: RoutineDraft
): EditorDrafts<RoutineDraft> {
  const latest = withTypedName(saved, drafts.savedDraft);
  return rebaseDrafts(drafts, latest, mergeRoutineDrafts);
}

export function toRoutineSaveRequest(
  id: string,
  drafts: EditorDrafts<RoutineDraft>
): UpdateRoutineRequest {
  const request = toListSaveRequest(id, drafts, toEntryRequest);
  const sent = drafts.sentDraft ?? drafts.draft;
  return { ...request, ...toAnnouncementChange(drafts.savedDraft, sent) };
}

function toAnnouncementChange(before: RoutineDraft, after: RoutineDraft) {
  const settingsBefore = toAnnouncementSettings(before);
  const settingsAfter = toAnnouncementSettings(after);
  return toChangedFields(settingsBefore, settingsAfter);
}

function toAnnouncementSettings({ announcesStart, announcesEnd }: RoutineAnnouncements) {
  return {
    announcesStart: isAnnouncementOn(announcesStart),
    announcesEnd: isAnnouncementOn(announcesEnd),
  };
}

function toEntryRequest(entry: EntryDraft) {
  if ('view' in entry) {
    return { id: entry.key, taskViewId: entry.view.id };
  }

  return 'task' in entry
    ? { id: entry.key, taskId: entry.task.id }
    : { id: entry.key, routineId: entry.routine.id };
}
