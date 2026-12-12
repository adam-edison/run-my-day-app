import { assertEvent, or, stateIn } from 'xstate';

import type { TaskIdRequest, UpdateTaskRequest } from '../task/task.domain';
import { toStepDrafts } from './step-draft.helpers';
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

export function toSavingContents({ context }: TaskEditorPieceInput) {
  const savingKeys = context.draft.steps.map(step => step.key);
  return { savingKeys, hasPendingChange: false };
}

export function toSavedContents({ context, event }: TaskEditorPieceInput) {
  assertEvent(event, 'saved');
  const { task, editEventId } = event.savedTask;
  const savedIds = context.savingKeys.flatMap((key, index) => {
    const step = task.steps[index];
    return step === undefined ? [] : [[key, step.id] as const];
  });
  const stepIds = { ...context.stepIds, ...Object.fromEntries(savedIds) };
  return { editEventId, stepIds, retryCount: 0, rejection: null };
}

export function toRetryDelay({ context }: TaskEditorPieceInput): number {
  const delay = 1000 * 2 ** context.retryCount;
  return Math.min(delay, longestRetryDelayMilliseconds);
}

export function toSaveRequest({ context }: TaskEditorPieceInput): UpdateTaskRequest {
  const steps = context.draft.steps.map(step => ({
    ...step,
    id: step.id ?? context.stepIds[step.key],
  }));
  const changes = toTaskChanges({ ...context.draft, steps });
  return { id: context.taskId, ...changes, editEventId: context.editEventId };
}

export function toClearedContents() {
  return { ...noFieldErrors, rejection: null, unconfirmedChange: null };
}

export function toDraftChangedEvent({ event }: TaskEditorPieceInput) {
  assertEvent(event, ['titleChanged', 'dueChanged', 'stepsChanged', 'pasted', 'stepsDeleted']);
  const timing = toSaveTiming(event);
  return { type: 'draftChanged' as const, draft: event.draft, timing };
}

export function toRefusalContents({ event }: TaskEditorPieceInput) {
  assertEvent(event, ['loadRefused', 'saveRefused', 'deleteRefused']);
  return { rejection: event.rejection };
}

export function toLoadedContents({ event }: TaskEditorPieceInput) {
  assertEvent(event, 'loaded');
  const { title, steps, due } = event.task;
  const draft = { title, steps: toStepDrafts(steps), due: toDueDraft(due) };
  return { draft };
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

function toSaveTiming(event: TaskEditorEvent): SaveTiming {
  if (event.type === 'stepsChanged') {
    return event.timing;
  }

  return event.type === 'titleChanged' || event.type === 'dueChanged' ? 'typed' : 'tapped';
}
