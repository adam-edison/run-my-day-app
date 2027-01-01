import type { StepRunEvent } from '../activity-log/run-event.domain';
import type { BackgroundTask } from '../routine-run/background-task.domain';
import { toStepRunEvent } from '../routine-run/run-events.helpers';
import { listStepRunEvents } from '../routine-run/run-record.helpers';
import type { RunStep } from '../routine-run/run-step.domain';
import type { SavedRun } from '../routine-run/saved-run.domain';
import type { RecordedSteps, StepPlay } from './skipped-task.domain';

const MILLISECONDS_PER_SECOND = 1000;

export function toStepPlay({ occurredAt, itemId, changes }: StepRunEvent): StepPlay {
  const { runId, outerRunId = runId, taskId, place, outcome, stopReason = null } = changes;
  const { realSeconds, pausedSeconds, skippedAfterMilliseconds } = changes;
  const stoppedAfterMilliseconds = (realSeconds + pausedSeconds) * MILLISECONDS_PER_SECOND;
  return {
    runId: outerRunId,
    taskId,
    stepId: itemId,
    place,
    playedAt: Date.parse(occurredAt) + (skippedAfterMilliseconds ?? stoppedAfterMilliseconds),
    reason: outcome === 'skipped' ? outcome : stopReason,
  };
}

export function listRecordPlays({ runId, outerRunId, stepRuns }: RecordedSteps): StepPlay[] {
  return stepRuns.map(stepRun => {
    const event = toStepRunEvent({ runId, outerRunId }, stepRun);
    return toStepPlay(event);
  });
}

export function listRunPlays(run: SavedRun): StepPlay[] {
  const { runId, steps, currentIndex, currentStartedAt, isStepStarted = true } = run;
  const ended = listStepRunEvents(run).map(toStepPlay);
  const current = isStepStarted ? steps.slice(currentIndex, currentIndex + 1) : [];
  return [...ended, ...current.map(step => toCurrentPlay(step, runId, currentStartedAt))];
}

export function listBackgroundPlays(task: BackgroundTask): StepPlay[] {
  const { origin, steps, currentIndex, startedAt, endedAt, ends } = task;
  const { runId } = origin;
  const stepRuns = ends.map(({ stepRun }) => stepRun);
  const ended = listRecordPlays({ runId, stepRuns });
  const current = endedAt === null ? steps.slice(currentIndex, currentIndex + 1) : [];
  return [...ended, ...current.map(step => toCurrentPlay(step, runId, startedAt))];
}

function toCurrentPlay(step: RunStep, runId: string, startedAt: number): StepPlay {
  const { taskId, stepId, loopNumber, groups } = step;
  const place = { loopNumber, groups };
  return {
    runId,
    taskId,
    stepId,
    place,
    playedAt: startedAt,
    reason: null,
  };
}
