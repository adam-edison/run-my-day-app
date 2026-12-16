import { assertEvent } from 'xstate';

import { toAutosaveGuards } from '../editor/editor-regions.helpers';

import { isRoutineTooLong } from '../routine/routine-estimate.helpers';
import {
  findTooDeepRoutines,
  findTooLongContainers,
  toContainerTooLongMessage,
  toTooDeepMessage,
} from '../routine/routine-nesting.helpers';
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

const tooLongMessage = 'A routine can be at most 24 hours.';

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
  return { draft: event.draft, ...errors, rejection: null, retryCount: 0, isTaskPending: false };
}

export function toLoadedContents({ event }: RoutineEditorPieceInput) {
  assertEvent(event, 'loaded');
  const { name, entries } = event.routine;
  const draft = { name, entries: toEntryDrafts(entries) };
  const { tasks, routines, dayAndTimeHistory } = event;
  return { draft, tasks, routines, dayAndTimeHistory };
}

export function toRefusalContents({ event }: RoutineEditorPieceInput) {
  assertEvent(event, ['loadRefused', 'saveRefused']);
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

export const { leaveDialogStates } = toAutosaveGuards('routineEditor');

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
  const draft = { id: routineId, name, entries };
  const tooDeep = findTooDeepRoutines(draft, routines);

  if (tooDeep.length > 0) {
    return [toTooDeepMessage(tooDeep)];
  }

  if (isRoutineTooLong(entries)) {
    return [tooLongMessage];
  }

  const containers = findTooLongContainers(draft, routines);
  return containers.length === 0 ? [] : [toContainerTooLongMessage(containers)];
}
