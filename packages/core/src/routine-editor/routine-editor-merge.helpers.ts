import { assertEvent, or, stateIn } from 'xstate';

import { rebaseDrafts, settleSentDraft } from '../editor/draft-rebase.helpers';
import type { Routine, UpdateRoutineRequest } from '../routine/routine.domain';
import { refreshEntryDrafts } from './entry-draft.helpers';
import type { RoutineDraftChange } from './routine-draft-changes.domain';
import {
  hasEntryChange,
  hasRoutineDraftChange,
  keepTypedName,
  mergeRoutineDrafts,
  toRoutineDraft,
  toRoutineDraftChange,
} from './routine-draft-changes.helpers';
import { toDraftErrors } from './routine-editor-autosave.helpers';
import type {
  EntryDraft,
  RoutineEditorContext,
  RoutineEditorEvent,
  RoutineEditorPieceInput,
} from './routine-editor.domain';

export const isHolding = or([
  stateIn('#routineEditor.open.entries.dragging'),
  stateIn('#routineEditor.open.entries.selecting'),
]);

export function isNothingUnsent({ context }: RoutineEditorPieceInput): boolean {
  const change = toRoutineDraftChange(context.savedDraft, context.draft);
  return context.sentDraft === null && !hasRoutineDraftChange(change);
}

export function hasHeldRefresh({ context }: RoutineEditorPieceInput): boolean {
  return context.heldRoutine !== null;
}

export function toRefreshEvents({ context, event }: RoutineEditorPieceInput): RoutineEditorEvent[] {
  assertEvent(event, 'tasksRefreshed');
  const refreshed = event.routines.filter(routine => routine.id === context.routineId);
  return refreshed.map(routine => ({ type: 'itemRefreshed', routine }));
}

export function toMergedContents({ context, event }: RoutineEditorPieceInput) {
  assertEvent(event, 'itemRefreshed');
  const { routine } = event;
  const drafts = toRebasedDrafts(context, routine);
  const change = toRoutineDraftChange(drafts.savedDraft, drafts.draft);
  const entries = refreshEntryDrafts(drafts.draft.entries, context.tasks, context.routines);
  const draft = { ...drafts.draft, entries };
  const errors = hasRoutineDraftChange(change)
    ? toDraftErrors(context, draft)
    : { nameError: null, entriesError: null };
  return { ...drafts, ...errors, draft, isArchived: routine.isArchived, heldRoutine: null };
}

export function toHeldContents({ event }: RoutineEditorPieceInput) {
  assertEvent(event, 'itemRefreshed');
  return { heldRoutine: event.routine };
}

export function toHeldRefreshEvent({ context }: RoutineEditorPieceInput) {
  if (context.heldRoutine === null) {
    throw new Error('Only a refresh that waited can be shown.');
  }

  return { type: 'itemRefreshed' as const, routine: context.heldRoutine };
}

export function toSavedContents({ context, event }: RoutineEditorPieceInput) {
  assertEvent(event, 'saved');
  const settled = { retryCount: 0, rejection: null };

  if (context.heldRoutine !== null) {
    const drafts = settleSentDraft(context);
    return { ...drafts, ...settled, heldRoutine: event.routine };
  }

  const rebased = toRebasedDrafts(context, event.routine);
  const drafts = settleSentDraft(rebased);
  return { ...drafts, ...settled };
}

export function toSendingContents({ context }: RoutineEditorPieceInput) {
  return { sentDraft: context.sentDraft ?? context.draft };
}

export function toSaveRequest({ context }: RoutineEditorPieceInput): UpdateRoutineRequest {
  const sent = context.sentDraft ?? context.draft;
  const change = toRoutineDraftChange(context.savedDraft, sent);
  const { name } = change;
  return {
    id: context.routineId,
    ...(name === undefined ? {} : { name }),
    ...(hasEntryChange(change) ? { entryChanges: toEntryChanges(change) } : {}),
  };
}

function toRebasedDrafts(context: RoutineEditorContext, routine: Routine) {
  const saved = toRoutineDraft(routine);
  const latest = keepTypedName(saved, context.savedDraft);
  return rebaseDrafts(context, latest, mergeRoutineDrafts);
}

function toEntryChanges({ added, deletedKeys, order }: RoutineDraftChange) {
  const addedEntries = added.map(toEntryRequest);
  const changes = { added: addedEntries, deletedIds: deletedKeys };
  return order === undefined ? changes : { ...changes, order };
}

function toEntryRequest(entry: EntryDraft) {
  return 'task' in entry
    ? { id: entry.key, taskId: entry.task.id }
    : { id: entry.key, routineId: entry.routine.id };
}
