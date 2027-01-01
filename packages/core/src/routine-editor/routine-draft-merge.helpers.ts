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
import { toRoutineSettings, withChangedSettings } from '../routine/routine-settings.helpers';
import { toChosenAnnouncementMusic } from '../run-music/announcement-music.helpers';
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
  const settings = toRoutineSettings(change);
  const changed = Object.values(settings);
  return hasListDraftChange(change) || changed.some(setting => setting !== undefined);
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
  return { ...applyListDraftChange(draft, change), ...withChangedSettings(draft, change) };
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

function toFullSettings(settings: RoutineSettings): RoutineSettings {
  const { announcesStart, announcesEnd, music } = settings;
  return {
    announcesStart: isAnnouncementOn(announcesStart),
    announcesEnd: isAnnouncementOn(announcesEnd),
    music: toMusicSetting(music),
    ...toChosenAnnouncementMusic(settings),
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
