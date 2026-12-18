import { assertEvent } from 'xstate';

import { findSaveProblems } from '../routine/routine-nesting.helpers';
import {
  type RoutineEntryRequest,
  routineNameSchema,
  type UpdateRoutineRequest,
} from '../routine/routine.domain';
import { toEntryDrafts } from './entry-draft.helpers';
import type {
  EntryDraft,
  RoutineDraft,
  RoutineEditorContext,
  RoutineEditorPieceInput,
} from './routine-editor.domain';

export function isDraftInvalid({ context }: RoutineEditorPieceInput): boolean {
  return hasDraftErrors(context, context.draft);
}

export function isEventDraftInvalid({ context, event }: RoutineEditorPieceInput): boolean {
  assertEvent(event, 'draftChanged');
  return hasDraftErrors(context, event.draft);
}

export function isTypedChange({ event }: RoutineEditorPieceInput): boolean {
  assertEvent(event, 'draftChanged');
  return event.timing === 'typed';
}

export function toDraftContents({ context, event }: RoutineEditorPieceInput) {
  assertEvent(event, 'draftChanged');
  const errors = toDraftErrors(context, event.draft);
  return {
    draft: event.draft,
    ...errors,
    rejection: null,
    unconfirmedChange: null,
    createdTaskProblem: null,
    retryCount: 0,
    isTaskPending: false,
  };
}

export function toLoadedContents({ event }: RoutineEditorPieceInput) {
  assertEvent(event, 'loaded');
  const { name, entries, isArchived } = event.routine;
  const draft = { name, entries: toEntryDrafts(entries) };
  const { tasks, routines, dayAndTimeHistory } = event;
  return { draft, isArchived, tasks, routines, dayAndTimeHistory };
}

export function toArchiveSavedContents({ event }: RoutineEditorPieceInput) {
  assertEvent(event, 'archiveSaved');
  return { isArchived: event.routine.isArchived };
}

export function toArchiveUnconfirmedContents({ event }: RoutineEditorPieceInput) {
  assertEvent(event, 'archiveUnconfirmed');
  return { unconfirmedChange: event.change };
}

export function toRefusalContents({ event }: RoutineEditorPieceInput) {
  assertEvent(event, ['loadRefused', 'saveRefused', 'archiveRefused']);
  return { rejection: event.rejection };
}

export function toSaveRequest({ context }: RoutineEditorPieceInput): UpdateRoutineRequest {
  const { name, entries } = context.draft;
  const entryRequests = entries.map(toEntryRequest);
  return { id: context.routineId, name, entries: entryRequests };
}

export function readRoutineIdRequest({ context }: RoutineEditorPieceInput) {
  return { id: context.routineId };
}

function toEntryRequest(entry: EntryDraft): RoutineEntryRequest {
  return 'task' in entry ? { taskId: entry.task.id } : { routineId: entry.routine.id };
}

function hasDraftErrors(context: RoutineEditorContext, draft: RoutineDraft): boolean {
  const errors = toDraftErrors(context, draft);
  return errors.nameError !== null || errors.entriesError !== null;
}

function toDraftErrors({ routineId, routines }: RoutineEditorContext, draft: RoutineDraft) {
  const parsedName = routineNameSchema.safeParse(draft.name);
  const nameError = parsedName.error?.issues[0]?.message ?? null;
  const [entriesError = null] = toEntriesErrors(routineId, routines, draft);
  return { nameError, entriesError };
}

function toEntriesErrors(
  routineId: string,
  routines: RoutineEditorContext['routines'],
  { name, entries }: RoutineDraft
): string[] {
  const problems = findSaveProblems({ id: routineId, name, entries }, routines);
  return problems.map(problem => problem.message);
}
