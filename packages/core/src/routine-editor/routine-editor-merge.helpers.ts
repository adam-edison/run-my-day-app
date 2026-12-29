import { assertEvent, or, stateIn } from 'xstate';

import { settleSentDraft } from '../editor/draft-rebase.helpers';
import type { Routine, UpdateRoutineRequest } from '../routine/routine.domain';
import { refreshEntryDrafts, toRoutineDraft } from './entry-draft.helpers';
import {
  hasRoutineDraftChange,
  hasUnsentRoutineChange,
  rebaseRoutineDrafts,
  toRoutineDraftChange,
  toRoutineSaveRequest,
} from './routine-draft-merge.helpers';
import { toDraftErrors } from './routine-editor-autosave.helpers';
import type {
  RoutineEditorContext,
  RoutineEditorEvent,
  RoutineEditorPieceInput,
  RoutineEditorRejection,
} from './routine-editor.domain';

export const entryRefusals: RoutineEditorRejection[] = ['containsItself', 'tooDeep', 'tooLong'];

export const isHolding = or([
  stateIn('#routineEditor.open.entries.dragging'),
  stateIn('#routineEditor.open.entries.selecting'),
]);

export function isNothingUnsent({ context }: RoutineEditorPieceInput): boolean {
  return !hasUnsentRoutineChange(context);
}

export function hasHeldRefresh({ context }: RoutineEditorPieceInput): boolean {
  return context.heldRoutine !== null;
}

export function isRefusedEntryLost({ context, event }: RoutineEditorPieceInput): boolean {
  assertEvent(event, 'itemRefreshed');
  const { draft, rejection } = context;
  const { entries, isArchived } = event.routine;
  const keys = entries.map(entry => entry.id);
  const isEntryLost = draft.entries.some(entry => !keys.includes(entry.key));
  return rejection !== null && entryRefusals.includes(rejection) && isEntryLost && !isArchived;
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
  return toRoutineSaveRequest(context.routineId, context);
}

function toRebasedDrafts(context: RoutineEditorContext, routine: Routine) {
  const saved = toRoutineDraft(routine);
  return rebaseRoutineDrafts(context, saved);
}
