import { toUserDate } from '../day-and-time/user-date.helpers';
import { toStepRefusals } from '../task-editor/step-refusal.helpers';
import { defaultStepLoopCount, defaultStepWaitForDone } from '../task/step-limits.domain';
import type { CreateTaskRequest } from '../task/task-create.domain';
import { freshProgress } from '../task/step-loops.helpers';
import { toStepDone } from '../task/step-done.helpers';
import type { StepUpdate } from '../task/task-edit.domain';
import { isLockedStatus } from '../task/task-lock.helpers';
import {
  applyStepProgress,
  completeAllSteps,
  restartRecurringTask,
  toCompletionRecord,
  toStatusAfterSteps,
} from '../task/task-progress.helpers';
import { toTaskUpdate } from '../task/task-update.helpers';
import type { Completion } from '../task/completion-undo.domain';
import { toCompletionUndo } from '../task/completion-undo.helpers';
import type { NextDateMove } from '../task/next-date.domain';
import { moveToNextDate, toNextDate } from '../task/next-date.helpers';
import { isPostponement } from '../task/postpone.helpers';
import {
  type CompletionMoment,
  defaultStepEstimateSeconds,
  type Step,
  type Task,
} from '../task/task.domain';
import type {
  MarkStepDoneRequest,
  NextDateRequest,
  RestoreProgressRequest,
  UpdateTaskRequest,
} from '../task/task-request.domain';
import { parseWholeTaskRequest } from '../task/whole-task-request.helpers';
import { findTaskLengthRefusals } from './task-length.helpers';
import type {
  DeviceMoment,
  DeviceTaskChange,
  DeviceTaskSave,
  NewDeviceTask,
} from './device-changes.domain';

export function toNewDeviceTask({ request, createdAt }: NewDeviceTask): Task {
  const { operationId, stepId, title, status, priority, due, repeat } = request;
  const step = {
    id: stepId,
    title,
    estimateSeconds: defaultStepEstimateSeconds,
    loopCount: defaultStepLoopCount,
    waitForDone: defaultStepWaitForDone,
    ...freshProgress,
    groupId: null,
  };
  const fields = { title, status, priority, notes: '', due, repeat };
  const completion = { lastCompletedAt: null, completionCount: 0 };
  return { id: operationId, createdAt, ...fields, ...completion, groups: [], steps: [step] };
}

export function applyTaskSave(
  before: Task,
  request: UpdateTaskRequest,
  moment: DeviceMoment
): DeviceTaskSave {
  const parsed = parseWholeTaskRequest(before, request);

  if (!parsed.success) {
    const [stepRefusal = 'invalidTitle'] = toStepRefusals({ issues: parsed.error.issues });
    return { type: 'rejected', rejection: stepRefusal };
  }

  const result = toTaskUpdate(before, parsed.data, {
    previousRepeat: before.repeat,
    now: moment.now,
  });

  if (result.type === 'refused') {
    return { type: 'rejected', rejection: result.refusal };
  }

  const [lengthRefusal] = findTaskLengthRefusals(before, result.edit, moment.routines);

  if (lengthRefusal !== undefined) {
    return lengthRefusal;
  }

  const { removedRepeat: _removedRepeat, ...update } = result.update;
  const task = { ...before, ...update, steps: toSteps(update.steps) };
  const isOpen = before.status !== 'done';
  return { type: 'changed', task: isOpen ? restartIfRecurring(task, moment) : task };
}

export function applyStepDone(
  before: Task,
  request: MarkStepDoneRequest,
  moment: DeviceMoment
): DeviceTaskChange {
  const result = toStepDone(before, request);

  if (result.type === 'refused') {
    return { type: 'rejected', rejection: result.refusal };
  }

  return result.type === 'unchanged'
    ? { type: 'changed', task: before }
    : applyProgress(before, result, moment);
}

export function applyTaskCompletion(before: Task, moment: DeviceMoment): DeviceTaskChange {
  const steps = completeAllSteps(before.steps, before.groups);
  const status = toStatusAfterSteps(steps, before.status);
  return applyProgress(before, { steps, status }, moment);
}

export function applyProgressRestore(
  before: Task,
  { status, steps, due, repeat, lastCompletedAt, ...counts }: RestoreProgressRequest
): DeviceTaskChange {
  if (isLockedStatus(before.status) && status === before.status) {
    return { type: 'rejected', rejection: 'taskLocked' };
  }

  const restoredSteps = applyStepProgress(before.steps, steps);
  const completion = {
    lastCompletedAt,
    completionCount: counts.completionCount ?? before.completionCount,
    postponeCount: counts.postponeCount ?? before.postponeCount,
  };
  const restored = { status, steps: restoredSteps, due, repeat, ...completion };
  return { type: 'changed', task: { ...before, ...restored } };
}

export function applyNextDate(before: Task, request: NextDateRequest): DeviceTaskChange {
  const result = moveToNextDate(before, request);
  return result.type === 'refused'
    ? { type: 'rejected', rejection: result.refusal }
    : { type: 'changed', task: result.task };
}

export function withPostponeChange(
  before: Task,
  request: UpdateTaskRequest,
  { history, now }: Pick<DeviceMoment, 'history' | 'now'>
): UpdateTaskRequest {
  const [first, ...later] = history;

  if (first === undefined || request.due === undefined || request.postponeChange !== undefined) {
    return request;
  }

  const today = toUserDate([first, ...later], now);
  return isPostponement(before.due, request.due, today)
    ? { ...request, postponeChange: 1 }
    : request;
}

export function toNextDateRequest(
  before: Task,
  { history, now }: Pick<DeviceMoment, 'history' | 'now'>
): NextDateMove {
  const [first, ...later] = history;

  if (first === undefined) {
    return { type: 'none' };
  }

  const moment: CompletionMoment = { history: [first, ...later], now };
  const next = toNextDate(before, moment);

  if (next.type === 'none') {
    return next;
  }

  const { dueDate } = next;
  const today = toUserDate(moment.history, now);
  const request = { id: before.id, dueDate };
  const isPostponed = isPostponement(before.due, { date: dueDate }, today);
  return { type: 'found', request: isPostponed ? { ...request, postponeChange: 1 } : request };
}

export function applyCompletionUndo(before: Task, completion: Completion): DeviceTaskChange {
  const result = toCompletionUndo(before, completion);
  return result.type === 'refused'
    ? { type: 'rejected', rejection: result.refusal }
    : { type: 'changed', task: result.task };
}

export function withStepIds(request: UpdateTaskRequest, createId: () => string): UpdateTaskRequest {
  const steps = request.steps?.map(step => ({ ...step, id: step.id ?? createId() }));
  return steps === undefined ? request : { ...request, steps };
}

export function toCreateTaskRequest(request: CreateTaskRequest, createId: () => string) {
  return {
    ...request,
    operationId: request.operationId ?? createId(),
    stepId: request.stepId ?? createId(),
  };
}

function applyProgress(
  before: Task,
  { steps, status }: Pick<Task, 'steps' | 'status'>,
  moment: DeviceMoment
): DeviceTaskChange {
  const completion = toCompletionRecord(before, status, moment.now);
  const task = restartIfRecurring({ ...before, steps, status, ...completion }, moment);
  return { type: 'changed', task };
}

function restartIfRecurring(task: Task, { history, now }: DeviceMoment): Task {
  const [first, ...later] = history;

  if (first === undefined) {
    return task;
  }

  return restartRecurringTask(task, { history: [first, ...later], now });
}

function toSteps(updates: StepUpdate[]): Step[] {
  return updates.flatMap(({ id, groupId, ...step }) =>
    id === undefined ? [] : [{ id, ...step, groupId: groupId ?? null }]
  );
}
