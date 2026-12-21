import { maxTaskEstimateSeconds } from './step-limits.domain';
import type { EstimatedStep, EstimatedStepGroup } from './task-edit.domain';

const SECONDS_PER_MINUTE = 60;
const SECONDS_PER_HOUR = 3600;

export function toGroupEstimateSeconds(steps: EstimatedStep[], group: EstimatedStepGroup): number {
  const groupSteps = steps.filter(step => step.groupId === group.id);
  const stepSeconds = groupSteps.reduce(toStepSeconds, 0);
  return stepSeconds * group.loopCount;
}

export function toTaskEstimateSeconds(
  steps: EstimatedStep[],
  groups: EstimatedStepGroup[] = []
): number {
  const groupIds = groups.map(group => group.id);
  const groupedIds = new Set(groupIds);
  const ungrouped = steps.reduce((total, step) => toUngroupedTotal(total, step, groupedIds), 0);
  const grouped = groups.reduce((total, group) => toGroupTotal(total, steps, group), 0);
  return ungrouped + grouped;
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

export function toTaskSummaryText(
  steps: EstimatedStep[],
  groups: EstimatedStepGroup[] = []
): string {
  const stepCount = toStepCountText(steps);
  const estimate = toTaskEstimateText(steps, groups);
  return `${stepCount} · ${estimate}`;
}

export function toStepCountText(steps: unknown[]): string {
  return toCountText(steps.length, 'step');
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

function toUngroupedTotal(total: number, step: EstimatedStep, groupedIds: Set<string>): number {
  if (step.groupId != null && groupedIds.has(step.groupId)) {
    return total;
  }
  return total + step.estimateSeconds * step.loopCount;
}

function toStepSeconds(total: number, step: EstimatedStep): number {
  return total + step.estimateSeconds * step.loopCount;
}

function toGroupTotal(total: number, steps: EstimatedStep[], group: EstimatedStepGroup): number {
  const estimate = toGroupEstimateSeconds(steps, group);
  return total + estimate;
}
