import { and, assertEvent, not, stateIn } from 'xstate';

import { keepCurrentProgress } from './task-editor-step-done.helpers';
import type { TaskDraft, TaskEditorPieceInput } from './task-editor.domain';

export function isHistoryChange({ event }: TaskEditorPieceInput): boolean {
  assertEvent(event, 'draftChanged');
  return event.origin === 'history';
}

export function isUnchangedDraft({ event }: TaskEditorPieceInput): boolean {
  assertEvent(event, 'draftChanged');
  return JSON.stringify(event.previous) === JSON.stringify(event.draft);
}

export function isSameTypedField({ context, event }: TaskEditorPieceInput): boolean {
  assertEvent(event, 'draftChanged');
  const field = toChangedField(event.previous, event.draft);
  return event.timing === 'typed' && field === context.typingField;
}

export function hasUndo({ context }: TaskEditorPieceInput): boolean {
  return context.undoDrafts.length > 0;
}

export function hasRedo({ context }: TaskEditorPieceInput): boolean {
  return context.redoDrafts.length > 0;
}

export function toRecordedHistory({ context, event }: TaskEditorPieceInput) {
  assertEvent(event, 'draftChanged');
  const typingField = toChangedField(event.previous, event.draft);
  return { undoDrafts: [...context.undoDrafts, event.previous], redoDrafts: [], typingField };
}

export function toUndoChangeEvent({ context }: TaskEditorPieceInput) {
  const draft = context.undoDrafts.at(-1) ?? context.draft;
  return toHistoryChangeEvent(draft, context.draft);
}

export function toRedoChangeEvent({ context }: TaskEditorPieceInput) {
  const draft = context.redoDrafts.at(-1) ?? context.draft;
  return toHistoryChangeEvent(draft, context.draft);
}

const isDragging = stateIn('#taskEditor.open.steps.dragging');

export const isEditingOpen = and([stateIn('#taskEditor.open.dialog.closed'), not(isDragging)]);

export function toUndoneContents({ context }: TaskEditorPieceInput) {
  const draft = context.undoDrafts.at(-1) ?? context.draft;
  const undoDrafts = context.undoDrafts.slice(0, -1);
  const redoDrafts = [...context.redoDrafts, context.draft];
  const selectedKeys = toKeptSelection(context.selectedKeys, draft);
  return { undoDrafts, redoDrafts, selectedKeys, typingField: null };
}

export function toRedoneContents({ context }: TaskEditorPieceInput) {
  const draft = context.redoDrafts.at(-1) ?? context.draft;
  const redoDrafts = context.redoDrafts.slice(0, -1);
  const undoDrafts = [...context.undoDrafts, context.draft];
  const selectedKeys = toKeptSelection(context.selectedKeys, draft);
  return { undoDrafts, redoDrafts, selectedKeys, typingField: null };
}

function toHistoryChangeEvent(restored: TaskDraft, previous: TaskDraft) {
  return {
    type: 'draftChanged' as const,
    draft: keepCurrentProgress(restored, previous),
    previous,
    timing: 'tapped' as const,
    origin: 'history' as const,
  };
}

function toKeptSelection(selectedKeys: string[], draft: TaskDraft): string[] {
  const keys = draft.steps.map(step => step.key);
  return selectedKeys.filter(key => keys.includes(key));
}

function toChangedField(previous: TaskDraft, draft: TaskDraft): string {
  if (previous.title !== draft.title) {
    return 'title';
  }

  if (previous.status !== draft.status) {
    return 'status';
  }

  if (previous.due.date !== draft.due.date) {
    return 'dueDate';
  }

  if (previous.due.time !== draft.due.time) {
    return 'dueTime';
  }

  const titleEntries = previous.steps.map(step => [step.key, step.title] as const);
  const previousTitles = new Map(titleEntries);
  const renamed = draft.steps.find(step => previousTitles.get(step.key) !== step.title);
  return renamed === undefined ? 'steps' : `step:${renamed.key}`;
}
