import { toLimitAmount } from '../task-view/task-view-limit.helpers';
import type { TaskViewLimit } from '../task-view/task-view.domain';
import type { RunStep } from './saved-run.domain';
import type { StartedInView } from './run-place.domain';
import type { StepRunRecord } from './run-record.domain';

export function toStepsWithinLimit(
  steps: RunStep[],
  limit: TaskViewLimit | null,
  { started, stepRuns }: StartedInView
): RunStep[] {
  if (limit === null) {
    return steps;
  }

  const most = toLimitAmount(limit);

  if (limit.unit === 'steps') {
    const left = Math.max(0, most - started.length);
    return steps.slice(0, left);
  }

  if (limit.unit === 'tasks') {
    const entryKeys = [...started, ...steps].map(step => step.entryKey);
    const kept = [...new Set(entryKeys)].slice(0, most);
    return steps.filter(step => kept.includes(step.entryKey));
  }

  let seconds = toPlayedSeconds(started, stepRuns);
  const firstOver = steps.findIndex((step, index) => {
    seconds += toCountedSeconds(step);
    return seconds > most && (index > 0 || started.length > 0);
  });
  return firstOver === -1 ? steps : steps.slice(0, firstOver);
}

function toPlayedSeconds(started: RunStep[], stepRuns: StepRunRecord[]): number {
  const counted = started.filter(step => step.runsInBackground !== true);
  const stepIds = counted.map(step => step.stepId);
  const runs = stepRuns.filter(run => stepIds.includes(run.stepId)).slice(-counted.length);
  const isCurrentRunning = started.length > 0 && runs.length < counted.length;
  const current = isCurrentRunning ? counted.slice(-1) : [];
  const played = runs.reduce((total, run) => total + run.realSeconds, 0);
  const skipped = counted.reduce((total, step) => total + (step.secondsBeforeSkip ?? 0), 0);
  return current.reduce((total, step) => total + step.estimateSeconds, played + skipped);
}

function toCountedSeconds({ runsInBackground, estimateSeconds }: RunStep): number {
  return runsInBackground === true ? 0 : estimateSeconds;
}
