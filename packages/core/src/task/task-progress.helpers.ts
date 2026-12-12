import { findGroupingIssues, toOrderedGroups } from './grouping.helpers';
import {
  defaultStepLoopCount,
  type Step,
  type StepChanges,
  type StepRequest,
  type StepsUpdate,
  type Task,
  type TaskOutcome,
  type TaskStatus,
} from './task.domain';

export function markStepDone(
  steps: Step[],
  stepId: string,
  timeSpentSeconds: number | null
): Step[] {
  return steps.map(step =>
    step.id === stepId && !isStepEnded(step) ? { ...step, status: 'done', timeSpentSeconds } : step
  );
}

export function toTaskOutcome(steps: Pick<Step, 'status'>[]): TaskOutcome {
  const isEveryStepEnded = steps.every(isStepEnded);

  if (!isEveryStepEnded) {
    return 'open';
  }

  const hasDoneStep = steps.some(step => step.status === 'done');
  return hasDoneStep ? 'complete' : 'skipped';
}

export function toStatusAfterSteps(steps: Pick<Step, 'status'>[], status: TaskStatus): TaskStatus {
  return toTaskOutcome(steps) === 'complete' ? 'done' : status;
}

export function toStepsUpdate(
  before: Pick<Task, 'steps' | 'groups'>,
  changes: StepChanges,
  toNewId: () => string
): StepsUpdate {
  const { steps, groups } = toGroupedChanges(before, changes);
  const [issue] = findGroupingIssues(steps, groups);

  if (issue !== undefined) {
    return { type: 'refused', issue };
  }

  const savedGroupIdList = before.groups.map(group => group.id);
  const savedGroupIds = new Set(savedGroupIdList);
  const orderedGroups = toOrderedGroups(steps, groups);
  const identifiedGroups = orderedGroups.map(group => ({
    ...group,
    id: group.id !== undefined && savedGroupIds.has(group.id) ? group.id : toNewId(),
  }));
  const idEntries = identifiedGroups.map(group => [group.key, group.id] as const);
  const idByKey = new Map<string | null, string | null>([[null, null], ...idEntries]);
  const savedGroups = identifiedGroups.map(({ id, title, loopCount, parentKey }) => ({
    id,
    title,
    loopCount,
    parentGroupId: idByKey.get(parentKey) ?? null,
  }));
  const savedSteps = steps.map(({ groupKey, ...step }) => {
    const progressed = keepStepProgress(before.steps, step);
    return { ...progressed, groupId: idByKey.get(groupKey) ?? null };
  });
  return { type: 'resolved', steps: savedSteps, groups: savedGroups };
}

function keepStepProgress(savedSteps: Step[], stepRequest: StepRequest) {
  const { id, title, estimateSeconds } = stepRequest;
  const saved = savedSteps.find(step => step.id === id);
  const status = saved?.status ?? 'ready';
  const timeSpentSeconds = saved?.timeSpentSeconds ?? null;
  const loopCount = stepRequest.loopCount ?? saved?.loopCount ?? defaultStepLoopCount;
  const fields = { title, estimateSeconds, loopCount, status, timeSpentSeconds };
  return id === undefined ? fields : { id, ...fields };
}

function toGroupedChanges(before: Pick<Task, 'steps' | 'groups'>, { steps, groups }: StepChanges) {
  if (groups !== undefined) {
    const groupedSteps = steps.map(step => ({ ...step, groupKey: step.groupKey ?? null }));
    return { steps: groupedSteps, groups };
  }

  const groupedSteps = steps.map(step => {
    const saved = before.steps.find(candidate => candidate.id === step.id);
    return { ...step, groupKey: step.groupKey ?? saved?.groupId ?? null };
  });
  const savedGroups = before.groups.map(({ id, title, loopCount, parentGroupId }) => ({
    id,
    key: id,
    title,
    loopCount,
    parentKey: parentGroupId,
  }));
  const keptGroups = toOrderedGroups(groupedSteps, savedGroups);
  return { steps: groupedSteps, groups: keptGroups };
}

function isStepEnded({ status }: Pick<Step, 'status'>): boolean {
  return status === 'done' || status === 'skipped';
}
