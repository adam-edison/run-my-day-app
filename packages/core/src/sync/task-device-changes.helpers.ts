import { toTagIds } from '../label/label-references.helpers';
import { toStepRefusals } from '../task-editor/step-refusal.helpers';
import { defaultStepLoopCount, defaultStepWaitForDone } from '../task/step-limits.domain';
import type { CreateTaskRequest } from '../task/task-create.domain';
import { freshProgress } from '../task/step-loops.helpers';
import type { StepDoneResult } from '../task/step-done.domain';
import { toStepDone } from '../task/step-done.helpers';
import { toStepInterrupted } from '../task/step-interrupt.helpers';
import { toStepReady } from '../task/step-ready.helpers';
import type {
  CompleteTaskRequest,
  InterruptStepRequest,
  SetStepReadyRequest,
} from '../task/task-change.domain';
import type { StepUpdate } from '../task/task-edit.domain';
import { isLockedStatus } from '../task/task-lock.helpers';
import { toCompletionRecord, toRestoredRecord } from '../task/completion-record.helpers';
import type { CompletedTask } from '../task/extra-completion.domain';
import { restartCompletedTask } from '../task/extra-completion.helpers';
import { applyStepProgress, toCompletedProgress } from '../task/task-progress.helpers';
import { toTaskUpdate } from '../task/task-update.helpers';
import type { Completion } from '../task/completion-undo.domain';
import { toCompletionUndo } from '../task/completion-undo.helpers';
import { moveToNextDate } from '../task/next-date.helpers';
import { defaultStepEstimateSeconds, type Step, type Task } from '../task/task.domain';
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
  const { operationId, stepId, title, status, priority, categoryId, tagIds, due, repeat } = request;
  const step = {
    id: stepId,
    title,
    estimateSeconds: defaultStepEstimateSeconds,
    loopCount: defaultStepLoopCount,
    waitForDone: defaultStepWaitForDone,
    ...freshProgress,
    groupId: null,
  };
  const labels = { categoryId, tagIds: toTagIds(tagIds) };
  const fields = { title, status, priority, ...labels, notes: '', due, repeat };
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
    history: moment.history,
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
  const completion = { before, completed: task };
  return { type: 'changed', task: isOpen ? restartIfCompleted(completion, moment) : task };
}

export function applyStepDone(
  before: Task,
  request: MarkStepDoneRequest,
  moment: DeviceMoment
): DeviceTaskChange {
  const result = toStepDone(before, request);
  return applyStepResult(before, result, moment);
}

export function applyStepReady(
  before: Task,
  request: SetStepReadyRequest,
  moment: DeviceMoment
): DeviceTaskChange {
  const result = toStepReady(before, request);
  return applyStepResult(before, result, moment);
}

export function applyStepInterruption(
  before: Task,
  request: InterruptStepRequest,
  moment: DeviceMoment
): DeviceTaskChange {
  const result = toStepInterrupted(before, request);
  return applyStepResult(before, result, moment);
}

export function applyTaskCompletion(
  before: Task,
  request: CompleteTaskRequest,
  moment: DeviceMoment
): DeviceTaskChange {
  const completed = toCompletedProgress(before, request);
  return applyProgress(before, completed, moment);
}

export function applyProgressRestore(
  before: Task,
  request: RestoreProgressRequest
): DeviceTaskChange {
  const { status, steps, due, repeat } = request;

  if (isLockedStatus(before.status) && status === before.status) {
    return { type: 'rejected', rejection: 'taskLocked' };
  }

  const restoredSteps = applyStepProgress(before.steps, steps);
  const completion = toRestoredRecord(before, request);
  const restored = { status, steps: restoredSteps, due, repeat, ...completion };
  return { type: 'changed', task: { ...before, ...restored } };
}

export function applyNextDate(before: Task, request: NextDateRequest): DeviceTaskChange {
  const result = moveToNextDate(before, request);
  return result.type === 'refused'
    ? { type: 'rejected', rejection: result.refusal }
    : { type: 'changed', task: result.task };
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

function applyStepResult(
  before: Task,
  result: StepDoneResult,
  moment: DeviceMoment
): DeviceTaskChange {
  if (result.type === 'refused') {
    return { type: 'rejected', rejection: result.refusal };
  }

  return result.type === 'unchanged'
    ? { type: 'changed', task: before }
    : applyProgress(before, result, moment);
}

function applyProgress(
  before: Task,
  { steps, status }: Pick<Task, 'steps' | 'status'>,
  moment: DeviceMoment
): DeviceTaskChange {
  const completion = toCompletionRecord(before, status, moment.now);
  const completed = { ...before, steps, status, ...completion };
  const task = restartIfCompleted({ before, completed }, moment);
  return { type: 'changed', task };
}

function restartIfCompleted(completion: CompletedTask, { history, now }: DeviceMoment): Task {
  const [first, ...later] = history;

  if (first === undefined) {
    return completion.completed;
  }

  return restartCompletedTask(completion, { history: [first, ...later], now });
}

function toSteps(updates: StepUpdate[]): Step[] {
  return updates.flatMap(({ id, groupId, ...step }) =>
    id === undefined ? [] : [{ id, ...step, groupId: groupId ?? null }]
  );
}
