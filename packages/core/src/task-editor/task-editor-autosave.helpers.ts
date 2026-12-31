import { assertEvent } from 'xstate';

import { isSameValue } from '../change/item-changes.helpers';
import { toAutosaveGuards } from '../editor/editor-regions.helpers';

import type { TaskIdRequest } from '../task/task-request.domain';
import { toTaskProgress } from '../task/task-progress.helpers';
import { mergeDrafts, toTaskDraft } from './task-draft-changes.helpers';
import { parseTaskChanges, toTaskChangeErrors } from './task-changes.helpers';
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
  const isDueChanged = !isSameValue(previous.due, draft.due);
  const isDueUndone = isDueChanged ? origin === 'undo' : context.isDueUndone;
  return {
    draft,
    ...errors,
    undoRepeatRemoval,
    isDueUndone,
    rejection: null,
    unconfirmedChange: null,
    retryCount: 0,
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
    'labelsChanged',
    'notesChanged',
    'announcesResumingChanged',
    'extraCompletionsChanged',
    'dueChanged',
    'stepsChanged',
    'draftReplaced',
    'stepsDeleted',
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

export function toRestoredChangeEvent({ context, event }: TaskEditorPieceInput) {
  assertEvent(event, 'draftRestored');
  const merged = mergeDrafts(event.saved, event.draft, context.draft);
  return {
    type: 'draftChanged' as const,
    draft: withRepeatRules(merged),
    previous: context.draft,
    timing: 'typed' as const,
    origin: 'edit' as const,
  };
}

export function toRefusalContents({ event }: TaskEditorPieceInput) {
  assertEvent(event, [
    'loadRefused',
    'saveRefused',
    'markRefused',
    'readyRefused',
    'completeRefused',
    'restoreRefused',
  ]);
  const { rejection } = event;
  return event.type === 'saveRefused'
    ? { rejection, tooLongRoutineNames: event.tooLongRoutineNames, sentDraft: null }
    : { rejection, tooLongRoutineNames: [] };
}

export function toLoadedContents({ event }: TaskEditorPieceInput) {
  assertEvent(event, 'loaded');
  const draft = toTaskDraft(event.task);
  const savedProgress = toTaskProgress(event.task);
  const { dayAndTimeHistory } = event;
  return { draft, savedDraft: draft, savedProgress, dayAndTimeHistory };
}

export function copyEventSteps(effects: TaskEditorEffects, { event }: TaskEditorPieceInput): void {
  assertEvent(event, 'copied');
  effects.copySteps(event.items);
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
