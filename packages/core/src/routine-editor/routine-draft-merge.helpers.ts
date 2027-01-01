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
import type { RoutineSettings, UpdateRoutineRequest } from '../routine/routine.domain';
import { toMusicSetting } from '../run-music/music-setting.helpers';
import { isAnnouncementOn } from '../task/announcement-setting.helpers';
import type { EntryDraft, RoutineDraft, RoutineDraftChange } from './routine-editor.domain';

export function toRoutineDraftChange(
  before: RoutineDraft,
  after: RoutineDraft
): RoutineDraftChange {
  const listChange = toListDraftChange(before, after);
  return { ...listChange, ...toSettingsChange(before, after) };
}

export function hasRoutineDraftChange(change: RoutineDraftChange): boolean {
  const { announcesStart, announcesEnd, music } = change;
  const settings = [announcesStart, announcesEnd, music];
  return hasListDraftChange(change) || settings.some(setting => setting !== undefined);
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
  const { music = draft.music } = change;
  return { ...applyListDraftChange(draft, change), announcesStart, announcesEnd, music };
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
  return { ...request, ...toSettingsChange(drafts.savedDraft, sent) };
}

function toSettingsChange(before: RoutineDraft, after: RoutineDraft): RoutineSettings {
  const settingsBefore = toFullSettings(before);
  const settingsAfter = toFullSettings(after);
  return toChangedFields(settingsBefore, settingsAfter);
}

function toFullSettings({ announcesStart, announcesEnd, music }: RoutineSettings): RoutineSettings {
  return {
    announcesStart: isAnnouncementOn(announcesStart),
    announcesEnd: isAnnouncementOn(announcesEnd),
    music: toMusicSetting(music),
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
