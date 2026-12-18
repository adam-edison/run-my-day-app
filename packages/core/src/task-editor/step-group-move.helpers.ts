import type { StepDraft } from './step-draft.domain';
import type { TaskDraft } from './task-editor.domain';
import { toCleanedGroups } from './step-group-draft.helpers';

export function moveStepDraft(draft: TaskDraft, key: string, toIndex: number): TaskDraft {
  const fromIndex = draft.steps.findIndex(step => step.key === key);
  if (fromIndex === -1) {
    return draft;
  }
  const moving = draft.steps[fromIndex];
  if (moving === undefined) {
    return draft;
  }
  const without = toWithoutStep(draft.steps, fromIndex);
  const clamped = toClampedIndex(toIndex, without.length);
  const moveInput = { steps: draft.steps, moving, fromIndex, toIndex: clamped };
  const nextGroupId = toMovedGroupId(moveInput);
  const moved: StepDraft = { ...moving, groupId: nextGroupId === '' ? null : nextGroupId };
  const steps = toInsertedStep(without, moved, clamped);
  return toCleanedGroups({ ...draft, steps });
}

function toMovedGroupId(input: {
  steps: StepDraft[];
  moving: StepDraft;
  fromIndex: number;
  toIndex: number;
}): string {
  const without = toWithoutStep(input.steps, input.fromIndex);
  const before = without[input.toIndex - 1];
  const after = without[input.toIndex];
  if (input.moving.groupId !== null) {
    return toStayedGroupId(input.moving.groupId, before, after);
  }
  return toJoinedGroupId({ before, after, movesForward: input.toIndex > input.fromIndex });
}

function toStayedGroupId(
  groupId: string,
  before: StepDraft | undefined,
  after: StepDraft | undefined
): string {
  if (before?.groupId === groupId || after?.groupId === groupId) {
    return groupId;
  }
  return '';
}

function toJoinedGroupId(input: {
  before: StepDraft | undefined;
  after: StepDraft | undefined;
  movesForward: boolean;
}): string {
  const inside = toInsideGroupId(input.before, input.after);
  if (inside !== '') {
    return inside;
  }
  return toEdgeGroupId(input);
}

function toInsideGroupId(before: StepDraft | undefined, after: StepDraft | undefined): string {
  if (
    before !== undefined &&
    after !== undefined &&
    before.groupId !== null &&
    before.groupId === after.groupId
  ) {
    return before.groupId;
  }
  return '';
}

function toEdgeGroupId(input: {
  before: StepDraft | undefined;
  after: StepDraft | undefined;
  movesForward: boolean;
}): string {
  const forward = toForwardEdgeGroupId(input);
  if (forward !== '') {
    return forward;
  }
  return toBackwardEdgeGroupId(input);
}

function toForwardEdgeGroupId(input: {
  before: StepDraft | undefined;
  after: StepDraft | undefined;
  movesForward: boolean;
}): string {
  if (
    input.movesForward &&
    input.before?.groupId != null &&
    input.before.groupId !== input.after?.groupId
  ) {
    return input.before.groupId;
  }
  return '';
}

function toBackwardEdgeGroupId(input: {
  before: StepDraft | undefined;
  after: StepDraft | undefined;
  movesForward: boolean;
}): string {
  if (
    !input.movesForward &&
    input.after?.groupId != null &&
    input.after.groupId !== input.before?.groupId
  ) {
    return input.after.groupId;
  }
  return '';
}

function toWithoutStep(steps: StepDraft[], index: number): StepDraft[] {
  return [...steps.slice(0, index), ...steps.slice(index + 1)];
}

function toInsertedStep(steps: StepDraft[], step: StepDraft, index: number): StepDraft[] {
  return [...steps.slice(0, index), step, ...steps.slice(index)];
}

function toClampedIndex(index: number, length: number): number {
  const upper = Math.min(index, length);
  return Math.max(0, upper);
}
