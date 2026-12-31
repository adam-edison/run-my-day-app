import { applyTagChanges, toTaskLabels } from '../label/label-references.helpers';
import { applyStepChanges, toStepList } from './step-changes.helpers';
import {
  type UpdateTaskRequest,
  type WholeTaskRequest,
  wholeTaskRequestSchema,
} from './task-request.domain';
import type { StepGroupRequest } from './step-request.domain';
import type { StepGroup, Task } from './task.domain';

export function parseWholeTaskRequest(before: Task, request: UpdateTaskRequest) {
  const wholeRequest = toWholeTaskRequest(before, request);
  return wholeTaskRequestSchema.safeParse(wholeRequest);
}

export function toWholeTaskRequest(before: Task, request: UpdateTaskRequest): WholeTaskRequest {
  const { stepChanges: _stepChanges, tagChanges, ...sent } = request;
  const { title = before.title, priority = before.priority, notes = before.notes } = request;
  const saved = toTaskLabels(before);
  const categoryId = request.categoryId === undefined ? saved.categoryId : request.categoryId;
  const tagIds =
    tagChanges === undefined ? saved.tagIds : applyTagChanges(saved.tagIds, tagChanges);
  const due = request.due === undefined ? before.due : request.due;
  const keptRepeat = due === null ? null : before.repeat;
  const repeat = request.repeat === undefined ? keptRepeat : request.repeat;
  const stepList = toRequestedSteps(before, request);
  const labels = { categoryId, tagIds };
  return { ...sent, title, priority, ...labels, notes, ...stepList, due, repeat };
}

function keepOuterGroups(saved: StepGroup[], requested: StepGroupRequest[]): StepGroupRequest[] {
  const requestedIds = requested.map(group => group.id);
  return requested.map(group => {
    const savedId = saved.find(({ id }) => id === group.id)?.parentGroupId ?? null;
    const isKept = group.parentGroupId === undefined && savedId !== null;
    return isKept && requestedIds.includes(savedId) ? { ...group, parentGroupId: savedId } : group;
  });
}

function toRequestedSteps(
  before: Task,
  { groups, steps, stepChanges }: UpdateTaskRequest
): Pick<WholeTaskRequest, 'groups' | 'steps'> {
  if (steps !== undefined) {
    return { groups: keepOuterGroups(before.groups, groups ?? []), steps };
  }

  const savedSteps = toStepList(before);
  return stepChanges === undefined ? savedSteps : applyStepChanges(savedSteps, stepChanges);
}
