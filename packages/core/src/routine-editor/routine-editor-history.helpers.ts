import { assertEvent } from 'xstate';

import type { Task } from '../task/task.domain';
import { toTaskProgress } from '../task/task-progress.helpers';
import { toStatusRequest } from '../task/task-status-request.helpers';
import { refreshEntryDrafts } from './entry-draft.helpers';
import type {
  RoutineEditorContext,
  RoutineEditorEvent,
  RoutineEditorPieceInput,
} from './routine-editor.domain';
import type { CreatedTaskRequest } from './created-task.domain';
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

  const createdTask = entry.createdTask && toLatestTask(context, entry.createdTask);
  const opposite = { draft: context.draft, createdTask };
  const undoEntries = context.undoEntries.slice(0, -1);
  const redoEntries = [...context.redoEntries, opposite];
  const changes = createdTask === null ? [] : [toArchiveChange(createdTask)];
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
  const { createdTask } = entry;
  const changes = createdTask === null ? [] : [toRestoreChange(createdTask, context)];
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
  return { createdTaskProblem: event.problem };
}

export function readCreatedTaskRequest({ event }: RoutineEditorPieceInput) {
  assertEvent(event, 'createdTaskChangeRequested');
  const { change, title, request } = event;
  return { change, title, request };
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

function toLatestTask(context: RoutineEditorContext, task: Task): Task {
  return context.tasks.find(({ id }) => id === task.id) ?? task;
}

function toArchiveChange(task: Task): RoutineEditorEvent {
  const request = { type: 'update' as const, request: toStatusRequest(task, 'archived') };
  return { type: 'createdTaskChangeRequested', change: 'archive', title: task.title, request };
}

function toRestoreChange(before: Task, context: RoutineEditorContext): RoutineEditorEvent {
  const latest = toLatestTask(context, before);
  const request = toRestoreRequest(before, latest);
  return { type: 'createdTaskChangeRequested', change: 'restore', title: latest.title, request };
}

function toRestoreRequest(before: Task, latest: Task): CreatedTaskRequest {
  if (before.status === 'done') {
    return { type: 'progress', request: { id: before.id, ...toTaskProgress(before) } };
  }

  return { type: 'update', request: toStatusRequest(latest, before.status) };
}
