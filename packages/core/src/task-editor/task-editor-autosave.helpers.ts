import { assertEvent } from 'xstate';

import { toAutosaveGuards } from '../editor/editor-regions.helpers';

import type { TaskIdRequest, UpdateTaskRequest } from '../task/task-request.domain';
import { toTaskProgress } from '../task/task-progress.helpers';
import { toStepDrafts } from './step-draft.helpers';
import { toDraftWithSavedProgress } from './task-editor-saved-progress.helpers';
import {
  parseTaskChanges,
  toDueDraft,
  toTaskChanges,
  toTaskChangeErrors,
} from './task-changes.helpers';
import {
  noFieldErrors,
  type SaveTiming,
  type TaskDraft,
  type TaskEditorEffects,
  type TaskEditorEvent,
  type TaskEditorPieceInput,
} from './task-editor.domain';

export function isDraftInvalid({ context }: TaskEditorPieceInput): boolean {
  const changes = parseTaskChanges(context.draft);
  return !changes.success;
}

export function isEventDraftInvalid({ event }: TaskEditorPieceInput): boolean {
  assertEvent(event, 'draftChanged');
  const changes = parseTaskChanges(event.draft);
  return !changes.success;
}

export function isTypedChange({ event }: TaskEditorPieceInput): boolean {
  assertEvent(event, 'draftChanged');
  return event.timing === 'typed';
}

export function toDraftContents({ context, event }: TaskEditorPieceInput) {
  assertEvent(event, 'draftChanged');
  const changes = parseTaskChanges(event.draft);
  const errors = toTaskChangeErrors(changes.error?.issues ?? []);
  const { draft, previous, origin } = event;
  const undoRepeatRemoval =
    draft.repeat !== null &&
    (previous.repeat === null ? origin === 'undo' : context.undoRepeatRemoval);
  return {
    draft,
    ...errors,
    undoRepeatRemoval,
    rejection: null,
    unconfirmedChange: null,
    retryCount: 0,
  };
}

export function toSavedContents({ context, event }: TaskEditorPieceInput) {
  assertEvent(event, 'saved');
  const { task } = event.savedTask;
  const editEventId = event.savedTask.editEventId ?? context.editEventId;
  const draft = toDraftWithSavedProgress(context, task);
  const savedProgress = toTaskProgress(task);
  return {
    draft,
    savedStatus: task.status,
    savedProgress,
    undoRepeatRemoval: task.repeat === null && context.undoRepeatRemoval,
    editEventId,
    retryCount: 0,
    rejection: null,
  };
}

export function toRefreshedProgressContents({ context, event }: TaskEditorPieceInput) {
  assertEvent(event, 'progressRefreshed');
  const draft = toDraftWithSavedProgress(context, event.task);
  const savedProgress = toTaskProgress(event.task);
  return { draft, savedStatus: event.task.status, savedProgress };
}

export function toSaveRequest({ context }: TaskEditorPieceInput): UpdateTaskRequest {
  const { status, ...changes } = toTaskChanges(context.draft);
  const isUnchosen = status === context.savedStatus || status === 'done';
  const statusChange = isUnchosen ? {} : { status };
  const undo = context.undoRepeatRemoval ? { undoRepeatRemoval: true as const } : {};
  return {
    id: context.taskId,
    ...changes,
    ...statusChange,
    ...undo,
    editEventId: context.editEventId,
  };
}

export function toClearedContents() {
  return { ...noFieldErrors, rejection: null, unconfirmedChange: null };
}

export function toArchiveChangeEvent({ context }: TaskEditorPieceInput) {
  return {
    type: 'statusChanged' as const,
    draft: { ...context.draft, status: 'archived' as const },
  };
}

export function toDraftChangedEvent({ context, event }: TaskEditorPieceInput) {
  assertEvent(event, [
    'titleChanged',
    'statusChanged',
    'priorityChanged',
    'notesChanged',
    'dueChanged',
    'stepsChanged',
    'pasted',
    'stepsDeleted',
    'stepInserted',
  ]);
  const timing = toSaveTiming(event);
  return {
    type: 'draftChanged' as const,
    draft: withRepeatRules(event.draft),
    previous: context.draft,
    timing,
    origin: 'edit' as const,
  };
}

export function toRefusalContents({ event }: TaskEditorPieceInput) {
  assertEvent(event, [
    'loadRefused',
    'saveRefused',
    'markRefused',
    'completeRefused',
    'restoreRefused',
  ]);
  const tooLongRoutineNames = event.type === 'saveRefused' ? event.tooLongRoutineNames : [];
  return { rejection: event.rejection, tooLongRoutineNames };
}

export function toLoadedContents({ event }: TaskEditorPieceInput) {
  assertEvent(event, 'loaded');
  const { title, status, priority, notes, groups, steps, due, repeat } = event.task;
  const draft = {
    title,
    status,
    priority,
    notes,
    groups: groups.map(({ id, name, loopCount }) => ({ key: id, name, loopCount })),
    steps: toStepDrafts(steps),
    due: toDueDraft(due),
    repeat,
  };
  const savedProgress = toTaskProgress(event.task);
  return { draft, savedStatus: status, savedProgress, dayAndTimeHistory: event.dayAndTimeHistory };
}

export function copyEventSteps(effects: TaskEditorEffects, { event }: TaskEditorPieceInput): void {
  assertEvent(event, 'copied');
  effects.copySteps(event.steps);
}

export function readTaskIdRequest({ context }: TaskEditorPieceInput): TaskIdRequest {
  return { id: context.taskId };
}

export const { isSaved } = toAutosaveGuards('taskEditor');

function toSaveTiming(event: TaskEditorEvent): SaveTiming {
  if (event.type === 'stepsChanged' || event.type === 'dueChanged') {
    return event.timing;
  }

  return event.type === 'titleChanged' || event.type === 'notesChanged' ? 'typed' : 'tapped';
}

function withRepeatRules(draft: TaskDraft): TaskDraft {
  const hasDueDate = draft.due.date.trim() !== '';
  return hasDueDate ? draft : { ...draft, repeat: null };
}
