import { assertEvent } from 'xstate';

import type { Task } from '../task/task.domain';
import { toTaskProgress } from '../task/task-progress.helpers';
import { toStatusRequest } from '../task/task-status-request.helpers';
import { refreshEntryDrafts } from './entry-draft.helpers';
import { applyRoutineDraftChange, toRoutineDraftChange } from './routine-draft-changes.helpers';
import type {
  RoutineDraft,
  RoutineEditorContext,
  RoutineEditorEvent,
  RoutineEditorPieceInput,
} from './routine-editor.domain';
import type { CreatedTaskRequest } from './created-task.domain';
import type {
  RoutineHistoryEntry,
  RoutineHistoryStep,
  RoutineHistoryStepInput,
  RoutineRecordedChange,
} from './routine-editor-history.domain';

export function hasUndo({ context }: RoutineEditorPieceInput): boolean {
  return context.undoEntries.length > 0;
}

export function hasRedo({ context }: RoutineEditorPieceInput): boolean {
  return context.redoEntries.length > 0;
}

export function isRecordedChange({ event }: RoutineEditorPieceInput): boolean {
  assertEvent(event, 'draftChanged');
  return event.recorded !== null;
}

export function toRecordedHistory({ context, event }: RoutineEditorPieceInput) {
  assertEvent(event, 'draftChanged');
  const entries = toHistoryEntries(event.recorded, event.draft);
  return { undoEntries: [...context.undoEntries, ...entries], redoEntries: [] };
}

export function toJoinedHistory({ context, event }: RoutineEditorPieceInput) {
  assertEvent(event, 'draftChanged');
  const { name } = event.draft;
  const older = context.undoEntries.slice(-1);
  const joined = older.map(entry => ({ ...entry, redo: { ...entry.redo, name } }));
  return { undoEntries: [...context.undoEntries.slice(0, -1), ...joined], redoEntries: [] };
}

export function toUndoStep({ context }: RoutineEditorPieceInput): RoutineHistoryStep {
  const [entry] = context.undoEntries.slice(-1);

  if (entry === undefined) {
    throw new Error('Undo needs a change to reverse.');
  }

  const createdTask = entry.createdTask && toLatestTask(context, entry.createdTask);
  const opposite = { ...entry, createdTask };
  const undoEntries = context.undoEntries.slice(0, -1);
  const redoEntries = [...context.redoEntries, opposite];
  const changes = createdTask === null ? [] : [toArchiveChange(createdTask)];
  const history = { undoEntries, redoEntries };
  return toHistoryStep({ context, change: entry.undo, history, changes });
}

export function toRedoStep({ context }: RoutineEditorPieceInput): RoutineHistoryStep {
  const [entry] = context.redoEntries.slice(-1);

  if (entry === undefined) {
    throw new Error('Redo needs a change to replay.');
  }

  const redoEntries = context.redoEntries.slice(0, -1);
  const undoEntries = [...context.undoEntries, entry];
  const { createdTask } = entry;
  const changes = createdTask === null ? [] : [toRestoreChange(createdTask, context)];
  const history = { undoEntries, redoEntries };
  return toHistoryStep({ context, change: entry.redo, history, changes });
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
  change,
  history,
  changes,
}: RoutineHistoryStepInput): RoutineHistoryStep {
  const changed = applyRoutineDraftChange(context.draft, change);
  const entries = refreshEntryDrafts(changed.entries, context.tasks, context.routines);
  const draft = { ...changed, entries };
  const keys = entries.map(({ key }) => key);
  const selectedKeys = context.selectedKeys.filter(key => keys.includes(key));
  const draftEvent: RoutineEditorEvent = {
    type: 'draftChanged',
    draft,
    timing: 'tapped',
    recorded: null,
  };
  return { contents: { ...history, selectedKeys }, events: [draftEvent, ...changes] };
}

function toHistoryEntries(
  recorded: RoutineRecordedChange | null,
  draft: RoutineDraft
): RoutineHistoryEntry[] {
  if (recorded === null) {
    return [];
  }

  const { previous, createdTask } = recorded;
  const undo = toRoutineDraftChange(draft, previous);
  const redo = toRoutineDraftChange(previous, draft);
  return [{ undo, redo, createdTask }];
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
