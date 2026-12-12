import { toItemsEstimateSeconds, toTaskItems } from './grouping.helpers';
import type { EstimatedGroup, EstimatedStep, EstimatedTask } from './task.domain';

const SECONDS_PER_MINUTE = 60;
const SECONDS_PER_HOUR = 3600;

export function toTaskTree<S extends EstimatedStep, G extends EstimatedGroup>({
  steps,
  groups,
}: EstimatedTask<S, G>) {
  const groupedSteps = steps.map(step => ({ ...step, groupKey: step.groupId }));
  const groupNodes = groups.map(group => ({
    ...group,
    key: group.id,
    parentKey: group.parentGroupId,
  }));
  return toTaskItems(groupedSteps, groupNodes);
}

export function toTaskEstimateSeconds(task: EstimatedTask): number {
  const tree = toTaskTree(task);
  return toItemsEstimateSeconds(tree);
}

export function toTaskEstimateText(task: EstimatedTask): string {
  const seconds = toTaskEstimateSeconds(task);
  return formatEstimate(seconds);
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
