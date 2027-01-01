import { fromCallback } from 'xstate';

import {
  isStepReshaped,
  toLatestStepSplit,
  toStepSplitUndo,
} from '../task-editor/step-split-changes.helpers';
import type { TaskEditorRefusal } from '../task-editor/task-editor-api.domain';
import type {
  TaskMenuEntry,
  TaskMenuEvent,
  TaskMenuRequest,
  TaskMenuSplit,
  TaskMenuTools,
} from './task-menu.domain';
import { toMenuCompletion } from './task-menu.helpers';

export function createTaskMenuRequest<Input>(
  tools: TaskMenuTools,
  attempt: (tools: TaskMenuTools, input: Input, signal: AbortSignal) => Promise<TaskMenuEvent>
) {
  return fromCallback<TaskMenuEvent, Input>(({ input, sendBack }) => {
    const controller = new AbortController();
    const answer = attempt(tools, input, controller.signal);
    void answer.catch(() => ({ type: 'failed' as const })).then(sendBack);

    return () => controller.abort();
  });
}

export async function sendMenuChange(
  tools: TaskMenuTools,
  request: TaskMenuRequest,
  signal: AbortSignal
): Promise<TaskMenuEvent> {
  const { task: before, changeId, change } = request;
  const { id } = before;

  if (change.type === 'nextDate') {
    const result = await tools.taskApi.moveToNextDate({ id, changeId }, signal);
    return result.type === 'moved'
      ? { type: 'changed', before, task: result.task }
      : toRefusal(result);
  }

  if (change.type === 'split') {
    return sendSplit(tools, { ...request, ...change }, signal);
  }

  const save = { id, ...change.fields, editEventId: null, changeId };
  const result = await tools.taskApi.saveTask(save, signal);

  return result.type === 'saved'
    ? { type: 'changed', before, task: result.savedTask.task }
    : toRefusal(result);
}

export async function sendMenuUndo(
  tools: TaskMenuTools,
  entry: TaskMenuEntry,
  signal: AbortSignal
): Promise<TaskMenuEvent> {
  const { task, changeId, change } = entry.request;

  if (change.type === 'split') {
    return sendSplitUndo(tools, { ...entry, stepId: change.stepId }, signal);
  }

  const undo = { id: task.id, completionId: changeId, completion: toMenuCompletion(entry) };
  const result = await tools.taskApi.undoCompletion(undo, signal);
  return result.type === 'restored' ? { type: 'undone' } : toRefusal(result);
}

export async function sendMenuRedo(
  tools: TaskMenuTools,
  request: TaskMenuRequest,
  signal: AbortSignal
): Promise<TaskMenuEvent> {
  const { task, change } = request;
  const result = await tools.taskApi.getTask({ id: task.id }, signal);

  if (result.type !== 'loaded') {
    return toRefusal(result);
  }

  if (change.type === 'split' && isStepReshaped(task, result.task, change.stepId)) {
    return { type: 'refused', rejection: 'stepChanged' };
  }

  return sendMenuChange(tools, { ...request, task: result.task }, signal);
}

async function sendSplit(
  { taskApi, createId }: TaskMenuTools,
  { task, changeId, stepId, parts }: TaskMenuRequest & TaskMenuSplit,
  signal: AbortSignal
): Promise<TaskMenuEvent> {
  const loaded = await taskApi.getTask({ id: task.id }, signal);

  if (loaded.type !== 'loaded') {
    return toRefusal(loaded);
  }

  const { task: before } = loaded;
  const split = toLatestStepSplit(before, { key: stepId, parts, toKey: createId });

  if (split.type === 'refused') {
    return { type: 'refused', rejection: split.refusal };
  }

  const save = { id: task.id, stepChanges: split.stepChanges, editEventId: null, changeId };
  const result = await taskApi.saveTask(save, signal);
  return result.type === 'saved'
    ? { type: 'changed', before, task: result.savedTask.task }
    : toRefusal(result);
}

async function sendSplitUndo(
  { taskApi, createId }: TaskMenuTools,
  split: TaskMenuEntry & { stepId: string },
  signal: AbortSignal
): Promise<TaskMenuEvent> {
  const { id } = split.before;
  const loaded = await taskApi.getTask({ id }, signal);

  if (loaded.type !== 'loaded') {
    return toRefusal(loaded);
  }

  const undo = toStepSplitUndo(loaded.task, split);

  if (undo.type === 'refused') {
    return { type: 'refused', rejection: undo.refusal };
  }

  const save = { id, stepChanges: undo.stepChanges, editEventId: null, changeId: createId() };
  const result = await taskApi.saveTask(save, signal);
  return result.type === 'saved' ? { type: 'undone' } : toRefusal(result);
}

function toRefusal({ rejection }: TaskEditorRefusal): TaskMenuEvent {
  return { type: 'refused', rejection };
}
