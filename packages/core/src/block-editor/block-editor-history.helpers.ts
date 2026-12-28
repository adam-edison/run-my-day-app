import { assertEvent } from 'xstate';

import { isSameValue } from '../change/item-changes.helpers';
import { applyBlockDraftChange, toBlockDraftChange } from './block-draft.helpers';
import type { BlockEditorEvent, BlockEditorPieceInput } from './block-editor.domain';

export function isRecordedChange({ event }: BlockEditorPieceInput): boolean {
  assertEvent(event, 'draftChanged');
  return event.previous !== null && !isSameValue(event.previous, event.draft);
}

export function toRecordedHistory({ context, event }: BlockEditorPieceInput) {
  assertEvent(event, 'draftChanged');
  const { draft, previous } = event;
  const before = previous ?? draft;
  const undo = toBlockDraftChange(draft, before);
  const redo = toBlockDraftChange(before, draft);
  return { undoEntries: [...context.undoEntries, { undo, redo }], redoEntries: [] };
}

export function toJoinedHistory({ context, event }: BlockEditorPieceInput) {
  assertEvent(event, 'draftChanged');
  const { name } = event.draft;
  const older = context.undoEntries.slice(-1);
  const joined = older.map(entry => ({ ...entry, redo: { ...entry.redo, name } }));
  return { undoEntries: [...context.undoEntries.slice(0, -1), ...joined], redoEntries: [] };
}

export function toUndoChanges({ context }: BlockEditorPieceInput): BlockEditorEvent[] {
  return context.undoEntries.slice(-1).map(({ undo }) => ({
    type: 'draftChanged',
    draft: applyBlockDraftChange(context.draft, undo),
    timing: 'tapped',
    previous: null,
  }));
}

export function toRedoChanges({ context }: BlockEditorPieceInput): BlockEditorEvent[] {
  return context.redoEntries.slice(-1).map(({ redo }) => ({
    type: 'draftChanged',
    draft: applyBlockDraftChange(context.draft, redo),
    timing: 'tapped',
    previous: null,
  }));
}

export function toUndoneHistory({ context: { undoEntries, redoEntries } }: BlockEditorPieceInput) {
  return {
    undoEntries: undoEntries.slice(0, -1),
    redoEntries: [...redoEntries, ...undoEntries.slice(-1)],
  };
}

export function toRedoneHistory({ context: { undoEntries, redoEntries } }: BlockEditorPieceInput) {
  return {
    undoEntries: [...undoEntries, ...redoEntries.slice(-1)],
    redoEntries: redoEntries.slice(0, -1),
  };
}
