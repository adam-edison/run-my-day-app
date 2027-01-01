import { and, assertEvent, not, stateIn } from 'xstate';

import { isMovingBack } from '../task/task-progress.helpers';
import { toChangedField } from './changed-field.helpers';
import type { TaskDraftChange } from './task-draft-changes.domain';
import {
  applyDraftChange,
  isTextOnlyChange,
  joinDraftChanges,
  toDraftChange,
} from './task-draft-changes.helpers';
import type {
  HistoryEntry,
  TaskDraft,
  TaskEditorContext,
  TaskEditorPieceInput,
} from './task-editor.domain';

export function isHistoryChange({ event }: TaskEditorPieceInput): boolean {
  assertEvent(event, 'draftChanged');
  return event.origin !== 'edit';
}

export function isUnchangedDraft({ event }: TaskEditorPieceInput): boolean {
  assertEvent(event, 'draftChanged');
  return JSON.stringify(event.previous) === JSON.stringify(event.draft);
}

export function isMovingBackChange({ context, event }: TaskEditorPieceInput): boolean {
  assertEvent(event, 'draftChanged');
  const { statusBeforeDone } = context.savedProgress;
  return isMovingBack({ ...event.previous, statusBeforeDone }, event.draft.status);
}

export function isSameTypedField({ context, event }: TaskEditorPieceInput): boolean {
  assertEvent(event, 'draftChanged');
  const field = toChangedField(event.previous, event.draft);
  const change = toDraftChange(event.previous, event.draft);
  const isSameField = field === context.typingField && isTextOnlyChange(change);
  return event.timing === 'typed' && isSameField;
}

export function hasUndo({ context }: TaskEditorPieceInput): boolean {
  return context.undoEntries.length > 0;
}

export function hasRedo({ context }: TaskEditorPieceInput): boolean {
  return context.redoEntries.length > 0;
}

export function isUndoDraft({ context }: TaskEditorPieceInput): boolean {
  return context.undoEntries.at(-1)?.kind === 'draft';
}

export function isRedoDraft({ context }: TaskEditorPieceInput): boolean {
  return context.redoEntries.at(-1)?.kind === 'draft';
}

export function toRecordedHistory({ context, event }: TaskEditorPieceInput) {
  assertEvent(event, 'draftChanged');
  const typingField = toChangedField(event.previous, event.draft);
  const entry = toDraftEntry(event.previous, event.draft);
  return { undoEntries: [...context.undoEntries, entry], redoEntries: [], typingField };
}

export function toJoinedHistory({ context, event }: TaskEditorPieceInput) {
  assertEvent(event, 'draftChanged');
  const older = context.undoEntries.at(-1);
  const newer = toDraftEntry(event.previous, event.draft);

  if (older?.kind !== 'draft') {
    return { undoEntries: [...context.undoEntries, newer], redoEntries: [] };
  }

  const joined: HistoryEntry = {
    kind: 'draft',
    undo: joinDraftChanges(newer.undo, older.undo),
    redo: joinDraftChanges(older.redo, newer.redo),
  };
  return { undoEntries: [...context.undoEntries.slice(0, -1), joined], redoEntries: [] };
}

export function toUndoChangeEvent({ context }: TaskEditorPieceInput) {
  const entry = context.undoEntries.at(-1);

  if (entry?.kind === 'progress') {
    return { type: 'completionUndoRequested' as const, completion: entry.completion };
  }

  if (entry?.undo.fields.status === 'done' && context.draft.status === 'archived') {
    const progress = { ...context.savedProgress, status: 'done' as const };
    return { type: 'progressRestoreRequested' as const, progress };
  }

  return toHistoryChangeEvent(entry?.undo, context.draft, 'undo');
}

export function toRedoChangeEvent({ context }: TaskEditorPieceInput) {
  const entry = context.redoEntries.at(-1);

  if (entry?.kind === 'progress') {
    return { type: 'progressRedoRequested' as const, action: entry.action };
  }

  return toHistoryChangeEvent(entry?.redo, context.draft, 'redo');
}

export const historyRegion = {
  initial: 'settled',
  on: {
    undoRequested: {
      guard: 'canUndo',
      target: '.settled',
      actions: ['raiseUndo', 'recordUndo'],
    },
    redoRequested: {
      guard: 'canRedo',
      target: '.settled',
      actions: ['raiseRedo', 'recordRedo'],
    },
    pageLeft: { target: '.settled', actions: 'clearHistory' },
  },
  states: {
    settled: {
      on: {
        draftChanged: [
          { guard: 'isIgnoredChange' },
          { guard: 'isMovingBackChange', actions: 'clearHistory' },
          { guard: 'isTypedChange', target: 'typing', actions: 'recordHistory' },
          { actions: 'recordHistory' },
        ],
      },
    },
    typing: {
      after: { typedChangeSaveDelay: 'settled' },
      on: {
        draftChanged: [
          { guard: 'isIgnoredChange' },
          { guard: 'isMovingBackChange', target: 'settled', actions: 'clearHistory' },
          {
            guard: 'isSameTypedField',
            target: 'typing',
            reenter: true,
            actions: 'joinHistory',
          },
          {
            guard: 'isTypedChange',
            target: 'typing',
            reenter: true,
            actions: 'recordHistory',
          },
          { target: 'settled', actions: 'recordHistory' },
        ],
      },
    },
  },
} as const;

const isDragging = stateIn('#taskEditor.open.steps.dragging');

export const isEditingOpen = and([stateIn('#taskEditor.open.dialog.closed'), not(isDragging)]);

export function toUndoneContents({ context }: TaskEditorPieceInput) {
  const entries = context.undoEntries.slice(-1);
  const undoEntries = context.undoEntries.slice(0, -1);
  const redoEntries = [...context.redoEntries, ...entries];
  const [undone] = entries.flatMap(entry => (entry.kind === 'draft' ? [entry.undo] : []));
  const selectedKeys = toKeptSelection(context, undone);
  return { undoEntries, redoEntries, selectedKeys, typingField: null };
}

export function toRedoneContents({ context }: TaskEditorPieceInput) {
  const entries = context.redoEntries.slice(-1);
  const redoEntries = context.redoEntries.slice(0, -1);
  const undoEntries = [...context.undoEntries, ...entries];
  const [redone] = entries.flatMap(entry => (entry.kind === 'draft' ? [entry.redo] : []));
  const selectedKeys = toKeptSelection(context, redone);
  return { undoEntries, redoEntries, selectedKeys, typingField: null };
}

function toDraftEntry(previous: TaskDraft, draft: TaskDraft) {
  const undo = toDraftChange(draft, previous);
  const redo = toDraftChange(previous, draft);
  return { kind: 'draft' as const, undo, redo };
}

function toHistoryChangeEvent(
  change: TaskDraftChange | undefined,
  previous: TaskDraft,
  origin: 'undo' | 'redo'
) {
  return {
    type: 'draftChanged' as const,
    draft: toHistoryDraft(previous, change),
    previous,
    timing: 'tapped' as const,
    origin,
  };
}

function toHistoryDraft(current: TaskDraft, change: TaskDraftChange | undefined): TaskDraft {
  if (change === undefined) {
    return current;
  }

  const restored = applyDraftChange(current, change);
  return current.status === 'done' ? { ...restored, status: current.status } : restored;
}

function toKeptSelection(
  { selectedKeys, draft }: Pick<TaskEditorContext, 'selectedKeys' | 'draft'>,
  change: TaskDraftChange | undefined
): string[] {
  const { steps, groups } = toHistoryDraft(draft, change);
  const keys = [...steps, ...groups].map(item => item.key);
  return selectedKeys.filter(key => keys.includes(key));
}
