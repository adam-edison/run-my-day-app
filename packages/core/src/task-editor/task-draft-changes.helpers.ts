import { isSameValue, joinItemEdits, toChangedFields } from '../change/item-changes.helpers';
import {
  applyTagChanges,
  hasTagChanges,
  toTagChanges,
  toTaskLabels,
} from '../label/label-references.helpers';
import { isAnnouncementOn } from '../task/announcement-setting.helpers';
import { keepCompletions } from '../task/repeat-completions.helpers';
import type { StepChanges, StepList } from '../task/step-changes.domain';
import { applyStepChanges, hasStepChanges, toStepChanges } from '../task/step-changes.helpers';
import { defaultStepWaitForDone } from '../task/step-limits.domain';
import { freshProgress, toMovedProgress } from '../task/step-loops.helpers';
import { hasSameOuterGroup } from '../task/step-tree.helpers';
import type { Task } from '../task/task.domain';
import type { StepDraft } from './step-draft.domain';
import { toGroupDrafts, toGroupRequests, toStepDrafts, toStepRequests } from './step-draft.helpers';
import { parseTaskChanges, toDueDraft } from './task-changes.helpers';
import type { TaskDraftChange, TaskDraftFields } from './task-draft-changes.domain';
import type { TaskDraft } from './task-editor.domain';

export function toTaskDraft(task: Task): TaskDraft {
  const { title, status, priority, notes, announcesResuming, extraCompletions } = task;
  const { groups, steps, due, repeat } = task;
  return {
    title,
    status,
    priority,
    ...toTaskLabels(task),
    notes,
    announcesResuming,
    extraCompletions,
    groups: toGroupDrafts(groups),
    steps: toStepDrafts(steps),
    due: toDueDraft(due),
    repeat,
  };
}

export function toDraftChange(before: TaskDraft, after: TaskDraft): TaskDraftChange {
  const fieldsBefore = toDraftFields(before);
  const fieldsAfter = toDraftFields(after);
  const stepsBefore = toDraftStepList(before);
  const stepsAfter = toDraftStepList(after);
  return {
    fields: toChangedFields(fieldsBefore, fieldsAfter),
    tagChanges: toTagChanges(before.tagIds, after.tagIds),
    stepChanges: toStepChanges(stepsBefore, stepsAfter),
  };
}

export function hasDraftChange({ fields, tagChanges, stepChanges }: TaskDraftChange): boolean {
  const isFieldChanged = Object.keys(fields).length > 0;
  return isFieldChanged || hasTagChanges(tagChanges) || hasStepChanges(stepChanges);
}

export function isTextOnlyChange({ stepChanges }: TaskDraftChange): boolean {
  const { groups, steps, order } = stepChanges;
  const moved = [...groups.added, ...groups.deletedIds, ...steps.added, ...steps.deletedIds];
  const isSoundChanged = steps.changed.some(step => step.startSoundChanges !== undefined);
  return moved.length === 0 && order === undefined && !isSoundChanged;
}

export function joinDraftChanges(older: TaskDraftChange, newer: TaskDraftChange): TaskDraftChange {
  const { groups, steps } = older.stepChanges;
  const changedGroups = joinItemEdits(groups.changed, newer.stepChanges.groups.changed);
  const changedSteps = joinItemEdits(steps.changed, newer.stepChanges.steps.changed);
  return {
    fields: { ...older.fields, ...newer.fields },
    tagChanges: older.tagChanges,
    stepChanges: {
      ...older.stepChanges,
      groups: { ...groups, changed: changedGroups },
      steps: { ...steps, changed: changedSteps },
    },
  };
}

export function applyDraftChange(
  draft: TaskDraft,
  { fields, tagChanges, stepChanges }: TaskDraftChange
): TaskDraft {
  const stepDrafts = hasStepChanges(stepChanges) ? toChangedSteps(draft, stepChanges) : {};
  const tagIds = applyTagChanges(draft.tagIds, tagChanges);
  const changed = { ...draft, ...fields, tagIds, ...stepDrafts };
  return withRepeatOf(draft, changed, 'repeat' in fields);
}

export function mergeDrafts(base: TaskDraft, own: TaskDraft, latest: TaskDraft): TaskDraft {
  const ownChange = toDraftChange(base, own);
  return applyDraftChange(latest, ownChange);
}

export function keepTypedText(saved: TaskDraft, typed: TaskDraft): TaskDraft {
  const { success, data: sent } = parseTaskChanges(typed);

  if (!success) {
    return saved;
  }

  const sentDue = toDueDraft(sent.due);
  const isDueKept = isSameValue(saved.due, sentDue);
  const steps = saved.steps.map(step => {
    const index = typed.steps.findIndex(candidate => candidate.key === step.key);
    const isSameTitle = sent.steps[index]?.title === step.title;
    return isSameTitle ? { ...step, title: typed.steps[index]?.title ?? step.title } : step;
  });
  const groups = saved.groups.map(group => {
    const index = typed.groups.findIndex(candidate => candidate.key === group.key);
    const isSameName = sent.groups[index]?.name === group.name;
    return isSameName ? { ...group, name: typed.groups[index]?.name ?? group.name } : group;
  });
  return {
    ...saved,
    title: saved.title === sent.title ? typed.title : saved.title,
    notes: saved.notes === sent.notes ? typed.notes : saved.notes,
    due: isDueKept ? typed.due : saved.due,
    steps,
    groups,
  };
}

function toDraftFields(draft: TaskDraft): TaskDraftFields {
  const { title, status, priority, categoryId, notes, due, repeat } = draft;
  const settings = {
    announcesResuming: isAnnouncementOn(draft.announcesResuming),
    extraCompletions: draft.extraCompletions ?? false,
  };
  return { title, status, priority, categoryId, notes, ...settings, due, repeat };
}

function toDraftStepList({ groups, steps }: TaskDraft): StepList {
  return { groups: toGroupRequests(groups), steps: toStepRequests(steps) };
}

function toChangedSteps(draft: TaskDraft, changes: StepChanges) {
  const before = toDraftStepList(draft);
  const { groups, steps } = applyStepChanges(before, changes);
  const stepDrafts = steps.map((step): StepDraft => {
    const { id, title, estimateSeconds, groupId = null, progress = freshProgress } = step;
    const { loopCount = 1, runsInBackground, announcesStart, startSounds, music } = step;
    const { waitForDone = defaultStepWaitForDone } = step;
    const current = draft.steps.find(candidate => candidate.key === id);
    const flags = { waitForDone, runsInBackground, announcesStart, startSounds, music };
    const settings = { key: id, title, estimateSeconds, loopCount, ...flags, groupId };

    if (current === undefined) {
      return { ...settings, ...progress };
    }

    const placeBefore = { groupId: current.groupId, groups: before.groups };
    const kept = toMovedProgress({
      saved: current,
      progress,
      isSameGroup: current.groupId === groupId,
      isSameOuterGroup: hasSameOuterGroup(placeBefore, { groupId, groups }),
    });
    return { ...settings, ...kept };
  });
  return { groups: toGroupDrafts(groups), steps: stepDrafts };
}

function withRepeatOf(
  { repeat: latest }: TaskDraft,
  changed: TaskDraft,
  isRepeatChanged: boolean
): TaskDraft {
  if (isRepeatChanged) {
    const repeat = latest === null ? changed.repeat : keepCompletions(latest, changed.repeat);
    return { ...changed, repeat };
  }

  return { ...changed, repeat: changed.due.date.trim() === '' ? null : latest };
}
