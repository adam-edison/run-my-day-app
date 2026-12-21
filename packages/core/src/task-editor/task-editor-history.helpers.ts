import { and, assertEvent, not, stateIn } from 'xstate';

import { isMovingBack } from '../task/task-progress.helpers';
import { keepCurrentProgress } from './task-editor-saved-progress.helpers';
import type { HistoryEntry, TaskDraft, TaskEditorPieceInput } from './task-editor.domain';

export function isHistoryChange({ event }: TaskEditorPieceInput): boolean {
  assertEvent(event, 'draftChanged');
  return event.origin !== 'edit';
}

export function isUnchangedDraft({ event }: TaskEditorPieceInput): boolean {
  assertEvent(event, 'draftChanged');
  return JSON.stringify(event.previous) === JSON.stringify(event.draft);
}

export function isMovingBackChange({ event }: TaskEditorPieceInput): boolean {
  assertEvent(event, 'draftChanged');
  return isMovingBack(event.previous, event.draft.status);
}

export function isSameTypedField({ context, event }: TaskEditorPieceInput): boolean {
  assertEvent(event, 'draftChanged');
  const field = toChangedField(event.previous, event.draft);
  return event.timing === 'typed' && field === context.typingField;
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
  const entry: HistoryEntry = { kind: 'draft', draft: event.previous };
  return { undoEntries: [...context.undoEntries, entry], redoEntries: [], typingField };
}

export function toUndoChangeEvent({ context }: TaskEditorPieceInput) {
  const entry = context.undoEntries.at(-1);

  if (entry?.kind === 'progress') {
    return { type: 'progressRestoreRequested' as const, progress: entry.before };
  }

  if (entry?.draft.status === 'done' && context.draft.status === 'archived') {
    const progress = { ...context.savedProgress, status: 'done' as const };
    return { type: 'progressRestoreRequested' as const, progress };
  }

  return toHistoryChangeEvent(entry?.draft ?? context.draft, context.draft, 'undo');
}

export function toRedoChangeEvent({ context }: TaskEditorPieceInput) {
  const entry = context.redoEntries.at(-1);

  if (entry?.kind === 'progress') {
    return { type: 'progressRedoRequested' as const, action: entry.action };
  }

  return toHistoryChangeEvent(entry?.draft ?? context.draft, context.draft, 'redo');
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
          { guard: 'isSameTypedField', target: 'typing', reenter: true },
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
  const entry = context.undoEntries.at(-1);
  const undoEntries = context.undoEntries.slice(0, -1);
  const redoEntries = [...context.redoEntries, toOppositeEntry(entry, context.draft)];
  const selectedKeys = toKeptSelection(context.selectedKeys, entry, context.draft);
  return { undoEntries, redoEntries, selectedKeys, typingField: null };
}

export function toRedoneContents({ context }: TaskEditorPieceInput) {
  const entry = context.redoEntries.at(-1);
  const redoEntries = context.redoEntries.slice(0, -1);
  const undoEntries = [...context.undoEntries, toOppositeEntry(entry, context.draft)];
  const selectedKeys = toKeptSelection(context.selectedKeys, entry, context.draft);
  return { undoEntries, redoEntries, selectedKeys, typingField: null };
}

function toOppositeEntry(entry: HistoryEntry | undefined, current: TaskDraft): HistoryEntry {
  return entry?.kind === 'progress' ? entry : { kind: 'draft', draft: current };
}

function toHistoryChangeEvent(restored: TaskDraft, previous: TaskDraft, origin: 'undo' | 'redo') {
  return {
    type: 'draftChanged' as const,
    draft: keepCurrentProgress(restored, previous),
    previous,
    timing: 'tapped' as const,
    origin,
  };
}

function toKeptSelection(
  selectedKeys: string[],
  entry: HistoryEntry | undefined,
  current: TaskDraft
): string[] {
  const draft = entry?.kind === 'draft' ? entry.draft : current;
  const keys = [...draft.steps, ...draft.groups].map(item => item.key);
  return selectedKeys.filter(key => keys.includes(key));
}

function toChangedField(previous: TaskDraft, draft: TaskDraft): string {
  if (previous.title !== draft.title) {
    return 'title';
  }

  if (previous.notes !== draft.notes) {
    return 'notes';
  }

  if (previous.status !== draft.status) {
    return 'status';
  }

  if (previous.priority !== draft.priority) {
    return 'priority';
  }

  if (previous.due.date !== draft.due.date) {
    return 'dueDate';
  }

  if (previous.due.time !== draft.due.time) {
    return 'dueTime';
  }

  if (JSON.stringify(previous.repeat) !== JSON.stringify(draft.repeat)) {
    return 'repeat';
  }

  const titleEntries = previous.steps.map(step => [step.key, step.title] as const);
  const previousTitles = new Map(titleEntries);
  const renamed = draft.steps.find(step => previousTitles.get(step.key) !== step.title);
  return renamed === undefined ? 'steps' : `step:${renamed.key}`;
}
