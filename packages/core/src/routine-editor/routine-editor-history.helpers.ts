import { assertEvent } from 'xstate';

import type { ChosenTaskStatus, Task, UpdateTaskRequest } from '../task/task.domain';
import { refreshEntryDrafts } from './entry-draft.helpers';
import type {
  CreatedTaskChange,
  RoutineEditorContext,
  RoutineEditorEvent,
  RoutineEditorPieceInput,
} from './routine-editor.domain';
import type { RoutineHistoryStep, RoutineHistoryStepInput } from './routine-editor-history.domain';

export function hasUndo({ context }: RoutineEditorPieceInput): boolean {
  return context.undoEntries.length > 0;
}

export function hasRedo({ context }: RoutineEditorPieceInput): boolean {
  return context.redoEntries.length > 0;
}

export function isRecordedChange({ event }: RoutineEditorPieceInput): boolean {
  assertEvent(event, 'draftChanged');
  return event.historyEntry !== null;
}

export function toRecordedHistory({ context, event }: RoutineEditorPieceInput) {
  assertEvent(event, 'draftChanged');
  const undoEntries = event.historyEntry === null ? [] : [event.historyEntry];
  return { undoEntries: [...context.undoEntries, ...undoEntries], redoEntries: [] };
}

export function toUndoStep({ context }: RoutineEditorPieceInput): RoutineHistoryStep {
  const [entry] = context.undoEntries.slice(-1);

  if (entry === undefined) {
    throw new Error('Undo needs a change to reverse.');
  }

  const createdTasks = toLatestTasks(context, entry.createdTask);
  const opposite = { draft: context.draft, createdTask: createdTasks.at(0) ?? null };
  const undoEntries = context.undoEntries.slice(0, -1);
  const redoEntries = [...context.redoEntries, opposite];
  const changes = createdTasks.map(task => toCreatedTaskChange('archive', task, 'archived'));
  return toHistoryStep({ context, entry, history: { undoEntries, redoEntries }, changes });
}

export function toRedoStep({ context }: RoutineEditorPieceInput): RoutineHistoryStep {
  const [entry] = context.redoEntries.slice(-1);

  if (entry === undefined) {
    throw new Error('Redo needs a change to replay.');
  }

  const opposite = { draft: context.draft, createdTask: entry.createdTask };
  const redoEntries = context.redoEntries.slice(0, -1);
  const undoEntries = [...context.undoEntries, opposite];
  const status = toChosenStatus(entry.createdTask?.status ?? 'ready');
  const createdTasks = toLatestTasks(context, entry.createdTask);
  const changes = createdTasks.map(task => toCreatedTaskChange('restore', task, status));
  return toHistoryStep({ context, entry, history: { undoEntries, redoEntries }, changes });
}

export function toCreatedTaskSavedContents({ context, event }: RoutineEditorPieceInput) {
  assertEvent(event, 'createdTaskChangeSaved');
  const tasks = context.tasks.map(task => (task.id === event.task.id ? event.task : task));
  const entries = refreshEntryDrafts(context.draft.entries, tasks, context.routines);
  return { tasks, draft: { ...context.draft, entries }, createdTaskProblem: null };
}

export function toCreatedTaskProblemContents({ event }: RoutineEditorPieceInput) {
  assertEvent(event, 'createdTaskChangeFailed');
  return { createdTaskProblem: event.change };
}

export function readCreatedTaskRequest({ event }: RoutineEditorPieceInput) {
  assertEvent(event, 'createdTaskChangeRequested');
  return { change: event.change, request: event.request };
}

function toHistoryStep({
  context,
  entry,
  history,
  changes,
}: RoutineHistoryStepInput): RoutineHistoryStep {
  const entries = refreshEntryDrafts(entry.draft.entries, context.tasks, context.routines);
  const draft = { ...entry.draft, entries };
  const keys = entries.map(({ key }) => key);
  const selectedKeys = context.selectedKeys.filter(key => keys.includes(key));
  const draftEvent: RoutineEditorEvent = {
    type: 'draftChanged',
    draft,
    timing: 'tapped',
    historyEntry: null,
  };
  return { contents: { ...history, selectedKeys }, events: [draftEvent, ...changes] };
}

function toLatestTasks(context: RoutineEditorContext, task: Task | null): Task[] {
  if (task === null) {
    return [];
  }

  const latest = context.tasks.find(({ id }) => id === task.id);
  return [latest ?? task];
}

function toChosenStatus(status: Task['status']): ChosenTaskStatus {
  return status === 'done' ? 'ready' : status;
}

function toCreatedTaskChange(
  change: CreatedTaskChange,
  task: Task,
  status: ChosenTaskStatus
): RoutineEditorEvent {
  const request = toStatusRequest(task, status);
  return { type: 'createdTaskChangeRequested', change, request };
}

function toStatusRequest(task: Task, status: ChosenTaskStatus): UpdateTaskRequest {
  const steps = task.steps.map(({ id, title, estimateSeconds, loopCount }) => ({
    id,
    title,
    estimateSeconds,
    loopCount,
  }));
  const { id, title, priority, notes, due, repeat } = task;
  return { id, title, status, priority, notes, steps, due, repeat, editEventId: null };
}
