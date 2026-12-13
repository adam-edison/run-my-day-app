import { assertEvent, or, stateIn } from 'xstate';

import type { TaskIdRequest, UpdateTaskRequest } from '../task/task.domain';
import { toRepeatDraftForDue } from '../task/repeat-due-change.helpers';
import { toRepeatDraft } from '../task/repeat-draft.helpers';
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
  longestRetryDelayMilliseconds,
  noFieldErrors,
  type SaveTiming,
  type TaskDraft,
  type TaskEditorContext,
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

export function toDraftContents({ event }: TaskEditorPieceInput) {
  assertEvent(event, 'draftChanged');
  const changes = parseTaskChanges(event.draft);
  const errors = toTaskChangeErrors(changes.error?.issues ?? []);
  return { draft: event.draft, ...errors, rejection: null, unconfirmedChange: null, retryCount: 0 };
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
    editEventId,
    retryCount: 0,
    rejection: null,
  };
}

export function toRetryDelay({ context }: TaskEditorPieceInput): number {
  const delay = 1000 * 2 ** context.retryCount;
  return Math.min(delay, longestRetryDelayMilliseconds);
}

export function toSaveRequest({ context }: TaskEditorPieceInput): UpdateTaskRequest {
  const { status, ...changes } = toTaskChanges(context.draft);
  const isUnchosen = status === context.savedStatus || status === 'done';
  const statusChange = isUnchosen ? {} : { status };
  return { id: context.taskId, ...changes, ...statusChange, editEventId: context.editEventId };
}

export function toClearedContents() {
  return { ...noFieldErrors, rejection: null, unconfirmedChange: null };
}

export function toDraftChangedEvent({ context, event }: TaskEditorPieceInput) {
  assertEvent(event, [
    'titleChanged',
    'statusChanged',
    'dueChanged',
    'repeatChanged',
    'stepsChanged',
    'pasted',
    'stepsDeleted',
  ]);
  const timing = toSaveTiming(event, context.draft);
  const draft =
    event.type === 'dueChanged' ? toDraftWithKeptRepeat(context, event.draft) : event.draft;
  return {
    type: 'draftChanged' as const,
    draft,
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
    'skipRefused',
    'restoreRefused',
    'deleteRefused',
  ]);
  return { rejection: event.rejection };
}

export function toLoadedContents({ event }: TaskEditorPieceInput) {
  assertEvent(event, 'loaded');
  const { title, status, steps, due, repeat } = event.task;
  const stepDrafts = toStepDrafts(steps);
  const repeatDraft = toRepeatDraft(repeat, due?.date ?? null);
  const draft = { title, status, steps: stepDrafts, due: toDueDraft(due), repeat: repeatDraft };
  return { draft, savedStatus: status, savedProgress: toTaskProgress(event.task) };
}

export function copyEventSteps(effects: TaskEditorEffects, { event }: TaskEditorPieceInput): void {
  assertEvent(event, 'copied');
  effects.copySteps(event.steps);
}

export function readTaskIdRequest({ context }: TaskEditorPieceInput): TaskIdRequest {
  return { id: context.taskId };
}

export const isSaved = stateIn('#taskEditor.open.autosave.saved');

export const isUnsaved = or([
  stateIn('#taskEditor.open.autosave.invalid'),
  stateIn('#taskEditor.open.autosave.retrying'),
  stateIn('#taskEditor.open.autosave.refused'),
]);

function toSaveTiming(event: TaskEditorEvent, previous: TaskDraft): SaveTiming {
  if (event.type === 'stepsChanged') {
    return event.timing;
  }

  if (event.type === 'repeatChanged') {
    return event.draft.repeat.interval === previous.repeat.interval ? 'tapped' : 'typed';
  }

  return event.type === 'titleChanged' || event.type === 'dueChanged' ? 'typed' : 'tapped';
}

function toDraftWithKeptRepeat(context: TaskEditorContext, draft: TaskDraft): TaskDraft {
  const previous = context.draft;
  const isRepeatUnchanged = JSON.stringify(previous.repeat) === JSON.stringify(draft.repeat);

  if (!isRepeatUnchanged) {
    return draft;
  }

  const anchorDates = [previous.due.date, context.savedProgress.due?.date ?? ''];
  const repeat = toRepeatDraftForDue(draft.repeat, anchorDates, draft.due.date);
  return { ...draft, repeat };
}
