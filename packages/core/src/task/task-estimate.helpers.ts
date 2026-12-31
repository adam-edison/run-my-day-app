import { maxTaskEstimateSeconds } from './step-limits.domain';
import { toGroupPath } from './step-tree.helpers';
import type { EstimatedStep, EstimatedStepGroup } from './task-edit.domain';

const SECONDS_PER_MINUTE = 60;
const SECONDS_PER_HOUR = 3600;

export function toGroupEstimateSeconds(
  steps: EstimatedStep[],
  groups: EstimatedStepGroup[],
  group: EstimatedStepGroup
): number {
  const innerGroups = groups.filter(inner => inner.parentGroupId === group.id);
  const innerSeconds = innerGroups.map(inner => toOwnSeconds(steps, inner.id) * inner.loopCount);
  const ownSeconds = toOwnSeconds(steps, group.id);
  const itemSeconds = innerSeconds.reduce(toSum, ownSeconds);
  return itemSeconds * group.loopCount;
}

export function toTaskEstimateSeconds(
  steps: EstimatedStep[],
  groups: EstimatedStepGroup[] = []
): number {
  const groupIds = groups.map(group => group.id);
  const groupedIds = new Set(groupIds);
  const ungrouped = steps.filter(step => !groupedIds.has(step.groupId ?? ''));
  const outerGroups = groups.filter(group => toGroupPath(group.id, groups).length === 1);
  const groupSeconds = outerGroups.map(group => toGroupEstimateSeconds(steps, groups, group));
  const ungroupedSeconds = toStepSeconds(ungrouped);
  return groupSeconds.reduce(toSum, ungroupedSeconds);
}

export function isTaskTooLong(steps: EstimatedStep[], groups: EstimatedStepGroup[] = []): boolean {
  return toTaskEstimateSeconds(steps, groups) > maxTaskEstimateSeconds;
}

export function toTaskEstimateText(
  steps: EstimatedStep[],
  groups: EstimatedStepGroup[] = []
): string {
  const seconds = toTaskEstimateSeconds(steps, groups);
  return formatEstimate(seconds);
}

export function formatGroupEstimate(seconds: number): string {
  return seconds === 0 ? '0 s' : formatEstimate(seconds);
}

export function formatEstimate(seconds: number): string {
  const hours = Math.floor(seconds / SECONDS_PER_HOUR);
  const minutes = Math.floor((seconds % SECONDS_PER_HOUR) / SECONDS_PER_MINUTE);
  const remainingSeconds = seconds % SECONDS_PER_MINUTE;
  const parts = [
    { value: hours, unit: 'h' },
    { value: minutes, unit: 'min' },
    { value: remainingSeconds, unit: 's' },
  ];
  const shownParts = parts.filter(part => part.value > 0);
  if (shownParts.length === 0) {
    return '0 min';
  }
  return shownParts.map(part => `${part.value} ${part.unit}`).join(' ');
}

export function toCountText(count: number, noun: string): string {
  return count === 1 ? `1 ${noun}` : `${count} ${noun}s`;
}

function toOwnSeconds(steps: EstimatedStep[], groupId: string): number {
  const ownSteps = steps.filter(step => step.groupId === groupId);
  return toStepSeconds(ownSteps);
}

function toStepSeconds(steps: EstimatedStep[]): number {
  return steps.map(step => step.estimateSeconds * step.loopCount).reduce(toSum, 0);
}

function toSum(total: number, seconds: number): number {
  return total + seconds;
}
