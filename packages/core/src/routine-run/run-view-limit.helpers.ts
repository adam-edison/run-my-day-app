import {
  isOverLimit,
  toCountedSeconds,
  toLimitSeconds,
} from '../task-view/task-view-limit.helpers';
import type { TaskViewLimit } from '../task-view/task-view.domain';
import type { RunStep } from './saved-run.domain';
import type { StartedInView } from './run-place.domain';

export function toStepsWithinLimit(
  steps: RunStep[],
  limit: TaskViewLimit | null,
  playedInView: StartedInView
): RunStep[] {
  const { started } = playedInView;

  if (limit === null) {
    return steps;
  }

  if (limit.unit === 'tasks') {
    const entryKeys = [...started, ...steps].map(step => step.entryKey);
    const kept = [...new Set(entryKeys)].slice(0, limit.count);
    return steps.filter(step => kept.includes(step.entryKey));
  }

  const most = toLimitSeconds(limit);
  const fitting = toFittingRunSteps(steps, limit);
  let seconds = toPlayedSeconds(playedInView);
  const firstOver = fitting.findIndex(step => {
    seconds += toCountedSeconds(step);
    return seconds > most;
  });
  return firstOver === -1 ? fitting : fitting.slice(0, firstOver);
}

export function toFittingRunSteps(steps: RunStep[], limit: TaskViewLimit | null): RunStep[] {
  return steps.filter(step => !isOverLimit(step, limit));
}

function toPlayedSeconds({ started, running, stepRuns }: StartedInView): number {
  const counted = started.filter(step => step.runsInBackground !== true);
  const ended = counted.filter(step => step !== running && step.secondsBeforeSkip === undefined);
  const stepIds = ended.map(step => step.stepId);
  const runs = stepRuns
    .filter(run => run.outcome !== 'skipped' && stepIds.includes(run.stepId))
    .slice(-ended.length);
  const played = runs.reduce((total, run) => total + run.realSeconds, 0);
  const skipped = counted.reduce((total, step) => total + (step.secondsBeforeSkip ?? 0), 0);
  const current = counted.find(step => step === running);
  return played + skipped + (current?.estimateSeconds ?? 0);
}
