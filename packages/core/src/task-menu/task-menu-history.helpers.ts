import { assertEvent } from 'xstate';

import { isTaskChange } from '../task/completion-undo.helpers';
import { readRequest, toMenuCompletion } from './task-menu.helpers';
import type { TaskMenuEffects, TaskMenuEntry, TaskMenuPieceInput } from './task-menu.domain';

export function hasUndo({ context }: Pick<TaskMenuPieceInput, 'context'>): boolean {
  return context.undoEntries.length > 0;
}

export function hasRedo({ context }: Pick<TaskMenuPieceInput, 'context'>): boolean {
  return context.redoEntries.length > 0;
}

export function readUndoEntry({ context }: Pick<TaskMenuPieceInput, 'context'>): TaskMenuEntry {
  return readLastEntry(context.undoEntries);
}

export function toRedoRequestContents(effects: TaskMenuEffects, { context }: TaskMenuPieceInput) {
  const { request, before } = readLastEntry(context.redoEntries);
  return { request: { ...request, task: before, changeId: effects.createId() } };
}

export function toChangedHistory(input: TaskMenuPieceInput) {
  const entries = toMadeEntries(input);
  const { undoEntries, redoEntries } = input.context;
  return entries.length === 0
    ? { undoEntries, redoEntries }
    : { undoEntries: [...undoEntries, ...entries], redoEntries: [] };
}

export function toRedoneHistory(input: TaskMenuPieceInput) {
  const undoEntries = [...input.context.undoEntries, ...toMadeEntries(input)];
  return { undoEntries, ...toRedoDroppedHistory(input) };
}

export function toUndoneHistory({ context }: TaskMenuPieceInput) {
  const redoEntries = [...context.redoEntries, readUndoEntry({ context })];
  return { redoEntries, ...toUndoDroppedHistory({ context }) };
}

export function toUndoDroppedHistory({ context }: Pick<TaskMenuPieceInput, 'context'>) {
  return { undoEntries: context.undoEntries.slice(0, -1) };
}

export function toRedoDroppedHistory({ context }: Pick<TaskMenuPieceInput, 'context'>) {
  return { redoEntries: context.redoEntries.slice(0, -1) };
}

function toMadeEntries({ context, event }: TaskMenuPieceInput): TaskMenuEntry[] {
  assertEvent(event, 'changed');
  const request = readRequest({ context });
  const entry = { request, before: event.before, after: event.task };
  const completion = toMenuCompletion(entry);
  const isKept = request.change.type === 'split' || isTaskChange(completion);
  return isKept ? [entry] : [];
}

function readLastEntry(entries: TaskMenuEntry[]): TaskMenuEntry {
  const [entry] = entries.slice(-1);

  if (entry === undefined) {
    throw new Error('Undo and Redo need a change to reverse or to repeat');
  }

  return entry;
}
