import type { Step } from './task.domain';

const SECONDS_PER_MINUTE = 60;
const SECONDS_PER_HOUR = 3600;

export function toTaskEstimateSeconds(steps: Pick<Step, 'estimateSeconds'>[]): number {
  return steps.reduce((total, step) => total + step.estimateSeconds, 0);
}

export function toTaskEstimateText(steps: Pick<Step, 'estimateSeconds'>[]): string {
  const seconds = toTaskEstimateSeconds(steps);
  return formatEstimate(seconds);
}

export function toTaskSummaryText(steps: Pick<Step, 'estimateSeconds'>[]): string {
  const stepCount = toStepCountText(steps);
  const estimate = toTaskEstimateText(steps);
  return `${stepCount} · ${estimate}`;
}

export function toStepCountText(steps: unknown[]): string {
  return toCountText(steps.length, 'step');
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

function toCountText(count: number, noun: string): string {
  return count === 1 ? `1 ${noun}` : `${count} ${noun}s`;
}
