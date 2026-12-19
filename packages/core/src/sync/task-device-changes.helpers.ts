import { toStepRefusals } from '../task-editor/step-refusal.helpers';
import { defaultStepLoopCount, defaultStepWaitForDone } from '../task/step-limits.domain';
import type { CreateTaskRequest } from '../task/task-create.domain';
import type { StepUpdate } from '../task/task-edit.domain';
import { isLockedStatus, isTerminalStatus } from '../task/task-lock.helpers';
import {
  applyStepProgress,
  completeAllSteps,
  interruptStep,
  isStepDone,
  markStepDone,
  restartRecurringTask,
  toLastCompletedAt,
  toStatusAfterSteps,
} from '../task/task-progress.helpers';
import { toTaskUpdate } from '../task/task-update.helpers';
import {
  defaultStepEstimateSeconds,
  type InterruptStepRequest,
  type MarkStepDoneRequest,
  type RestoreProgressRequest,
  type Step,
  type Task,
  type UpdateTaskRequest,
  updateTaskRequestSchema,
} from '../task/task.domain';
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
    status: 'ready' as const,
    timeSpentSeconds: null,
  };
  const fields = { title, status, priority, notes: '', due, repeat, lastCompletedAt: null };
  return { id: operationId, createdAt, ...fields, steps: [step] };
}

export function applyTaskSave(
  before: Task,
  request: UpdateTaskRequest,
  moment: DeviceMoment
): DeviceTaskSave {
  const parsed = updateTaskRequestSchema.safeParse(request);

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
  { stepId, timeSpentSeconds }: MarkStepDoneRequest,
  moment: DeviceMoment
): DeviceTaskChange {
  const hasStep = before.steps.some(step => step.id === stepId);

  if (!hasStep) {
    return { type: 'rejected', rejection: 'notFound' };
  }

  if (isTerminalStatus(before.status)) {
    return { type: 'rejected', rejection: 'taskLocked' };
  }

  if (isStepDone(before.steps, stepId)) {
    return { type: 'rejected', rejection: 'alreadyDone' };
  }

  const steps = markStepDone(before.steps, stepId, timeSpentSeconds);
  return applyProgress(before, steps, moment);
}

export function applyTaskCompletion(before: Task, moment: DeviceMoment): DeviceTaskChange {
  const steps = completeAllSteps(before.steps);
  return applyProgress(before, steps, moment);
}

export function applyStepInterrupt(
  before: Task,
  { stepId, timeSpentSeconds }: InterruptStepRequest
): DeviceTaskChange {
  const step = before.steps.find(candidate => candidate.id === stepId);

  if (step === undefined) {
    return { type: 'rejected', rejection: 'notFound' };
  }

  if (isLockedStatus(before.status)) {
    return { type: 'rejected', rejection: 'taskLocked' };
  }

  if (step.status === 'done') {
    return { type: 'rejected', rejection: 'alreadyDone' };
  }

  const steps = interruptStep(before.steps, stepId, timeSpentSeconds ?? 0);
  return { type: 'changed', task: { ...before, steps } };
}

export function applyProgressRestore(
  before: Task,
  { status, steps, due, repeat, lastCompletedAt }: RestoreProgressRequest
): DeviceTaskChange {
  if (isTerminalStatus(before.status) && status === before.status) {
    return { type: 'rejected', rejection: 'taskLocked' };
  }

  const restoredSteps = applyStepProgress(before.steps, steps);
  const restored = { status, steps: restoredSteps, due, repeat, lastCompletedAt };
  return { type: 'changed', task: { ...before, ...restored } };
}

export function withStepIds(request: UpdateTaskRequest, createId: () => string) {
  const steps = request.steps.map(step => ({ ...step, id: step.id ?? createId() }));
  return { ...request, steps };
}

export function toCreateTaskRequest(request: CreateTaskRequest, createId: () => string) {
  return {
    ...request,
    operationId: request.operationId ?? createId(),
    stepId: request.stepId ?? createId(),
  };
}

function applyProgress(before: Task, steps: Step[], moment: DeviceMoment): DeviceTaskChange {
  const status = toStatusAfterSteps(steps, before.status);
  const lastCompletedAt = toLastCompletedAt(before, status, moment.now);
  const task = restartIfRecurring({ ...before, steps, status, lastCompletedAt }, moment);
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
  return updates.flatMap(({ id, ...step }) => (id === undefined ? [] : [{ id, ...step }]));
}
