import { toStepRefusals } from '../task-editor/step-refusal.helpers';
import { defaultStepLoopCount } from '../task/step-limits.domain';
import type { CreateTaskRequest } from '../task/task-create.domain';
import type { StepUpdate } from '../task/task-edit.domain';
import { isTerminalStatus } from '../task/task-lock.helpers';
import {
  applyStepProgress,
  completeAllSteps,
  isStepDone,
  markStepDone,
  restartRecurringTask,
  toStatusAfterSteps,
} from '../task/task-progress.helpers';
import { toTaskUpdate } from '../task/task-update.helpers';
import {
  defaultStepEstimateSeconds,
  type MarkStepDoneRequest,
  type RestoreProgressRequest,
  type Step,
  type Task,
  type UpdateTaskRequest,
  updateTaskRequestSchema,
} from '../task/task.domain';
import type { DeviceMoment, DeviceTaskChange, NewDeviceTask } from './device-changes.domain';

export function toNewDeviceTask({ request, createdAt }: NewDeviceTask): Task {
  const { operationId, stepId, title, status, priority, due, repeat } = request;
  const step = {
    id: stepId,
    title,
    estimateSeconds: defaultStepEstimateSeconds,
    loopCount: defaultStepLoopCount,
    status: 'ready' as const,
    timeSpentSeconds: null,
  };
  const notes = '';
  return { id: operationId, createdAt, title, status, priority, notes, steps: [step], due, repeat };
}

export function applyTaskSave(
  before: Task,
  request: UpdateTaskRequest,
  moment: DeviceMoment
): DeviceTaskChange {
  const parsed = updateTaskRequestSchema.safeParse(request);

  if (!parsed.success) {
    const [stepRefusal = 'invalidTitle'] = toStepRefusals({ issues: parsed.error.issues });
    return { type: 'rejected', rejection: stepRefusal };
  }

  const result = toTaskUpdate(before, parsed.data, before.repeat);

  if (result.type === 'refused') {
    return { type: 'rejected', rejection: result.refusal };
  }

  const { update } = result;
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

export function applyProgressRestore(
  before: Task,
  { status, steps, due, repeat }: RestoreProgressRequest
): DeviceTaskChange {
  if (isTerminalStatus(before.status) && status === before.status) {
    return { type: 'rejected', rejection: 'taskLocked' };
  }

  const restoredSteps = applyStepProgress(before.steps, steps);
  return { type: 'changed', task: { ...before, status, steps: restoredSteps, due, repeat } };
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
  const task = restartIfRecurring({ ...before, steps, status }, moment);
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
