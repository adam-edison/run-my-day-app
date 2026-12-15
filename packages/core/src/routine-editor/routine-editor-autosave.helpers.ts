import { assertEvent, or, stateIn } from 'xstate';

import { isRoutineTooLong } from '../routine/routine-estimate.helpers';
import { routineNameSchema, type UpdateRoutineRequest } from '../routine/routine.domain';
import { longestRetryDelayMilliseconds } from '../task-editor/task-editor.domain';
import { toEntryDrafts } from './entry-draft.helpers';
import type { RoutineDraft, RoutineEditorPieceInput } from './routine-editor.domain';

const tooLongMessage = 'A routine can be at most 24 hours.';

export function isDraftInvalid({ context }: RoutineEditorPieceInput): boolean {
  return hasDraftErrors(context.draft);
}

export function isEventDraftInvalid({ event }: RoutineEditorPieceInput): boolean {
  assertEvent(event, 'draftChanged');
  return hasDraftErrors(event.draft);
}

export function isTypedChange({ event }: RoutineEditorPieceInput): boolean {
  assertEvent(event, 'draftChanged');
  return event.timing === 'typed';
}

export function toDraftContents({ event }: RoutineEditorPieceInput) {
  assertEvent(event, 'draftChanged');
  const errors = toDraftErrors(event.draft);
  return { draft: event.draft, ...errors, rejection: null, retryCount: 0 };
}

export function toLoadedContents({ event }: RoutineEditorPieceInput) {
  assertEvent(event, 'loaded');
  const { name, entries } = event.routine;
  const draft = { name, entries: toEntryDrafts(entries) };
  return { draft, tasks: event.tasks };
}

export function toRefusalContents({ event }: RoutineEditorPieceInput) {
  assertEvent(event, ['loadRefused', 'saveRefused']);
  return { rejection: event.rejection };
}

export function toRetryDelay({ context }: RoutineEditorPieceInput): number {
  const delay = 1000 * 2 ** context.retryCount;
  return Math.min(delay, longestRetryDelayMilliseconds);
}

export function toSaveRequest({ context }: RoutineEditorPieceInput): UpdateRoutineRequest {
  const { name, entries } = context.draft;
  const entryRequests = entries.map(entry => ({ taskId: entry.task.id }));
  return { id: context.routineId, name, entries: entryRequests };
}

export function readRoutineIdRequest({ context }: RoutineEditorPieceInput) {
  return { id: context.routineId };
}

export const isSaved = stateIn('#routineEditor.open.autosave.saved');

export const isUnsaved = or([
  stateIn('#routineEditor.open.autosave.invalid'),
  stateIn('#routineEditor.open.autosave.retrying'),
  stateIn('#routineEditor.open.autosave.refused'),
]);

function hasDraftErrors(draft: RoutineDraft): boolean {
  const errors = toDraftErrors(draft);
  return errors.nameError !== null || errors.entriesError !== null;
}

function toDraftErrors({ name, entries }: RoutineDraft) {
  const parsedName = routineNameSchema.safeParse(name);
  const nameError = parsedName.error?.issues[0]?.message ?? null;
  const entriesError = isRoutineTooLong(entries) ? tooLongMessage : null;
  return { nameError, entriesError };
}
