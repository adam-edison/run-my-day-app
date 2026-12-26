import { applyStepChanges, toStepList } from './step-changes.helpers';
import {
  type UpdateTaskRequest,
  type WholeTaskRequest,
  wholeTaskRequestSchema,
} from './task-request.domain';
import type { Task } from './task.domain';

export function parseWholeTaskRequest(before: Task, request: UpdateTaskRequest) {
  const wholeRequest = toWholeTaskRequest(before, request);
  return wholeTaskRequestSchema.safeParse(wholeRequest);
}

export function toWholeTaskRequest(before: Task, request: UpdateTaskRequest): WholeTaskRequest {
  const { stepChanges: _stepChanges, ...sent } = request;
  const { title = before.title, priority = before.priority, notes = before.notes } = request;
  const due = request.due === undefined ? before.due : request.due;
  const keptRepeat = due === null ? null : before.repeat;
  const repeat = request.repeat === undefined ? keptRepeat : request.repeat;
  const stepList = toRequestedSteps(before, request);
  return { ...sent, title, priority, notes, ...stepList, due, repeat };
}

function toRequestedSteps(
  before: Task,
  { groups, steps, stepChanges }: UpdateTaskRequest
): Pick<WholeTaskRequest, 'groups' | 'steps'> {
  if (steps !== undefined) {
    return { groups: groups ?? [], steps };
  }

  const savedSteps = toStepList(before);
  return stepChanges === undefined ? savedSteps : applyStepChanges(savedSteps, stepChanges);
}
