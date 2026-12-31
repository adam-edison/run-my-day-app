import { toSentPlace, toStepsWithoutTask } from '../routine-run/background-task.helpers';
import type { RunStep } from '../routine-run/run-step.domain';
import { toPauseEndsAt } from '../routine-run/run-pause.helpers';
import { toExpectedSeconds } from '../routine-run/run-time.helpers';
import type { AnnouncedRun, PlayOrder, StepMoment } from './announcement.domain';

const MILLISECONDS_PER_SECOND = 1000;

export function toPlayOrder(run: AnnouncedRun): PlayOrder {
  const current = { index: run.currentIndex, dueAt: run.currentStartedAt, endedIndex: null };
  const moments: StepMoment[] = [...listBackgroundMoments(run), current];
  const openTaskIds = [...run.openTaskIds];
  let { steps, currentIndex } = run;
  let dueAt = toCurrentStepEnd(run);

  while (currentIndex < steps.length) {
    const endedIndex = currentIndex;
    currentIndex += 1;
    let step = steps[currentIndex];

    while (step?.runsInBackground === true) {
      moments.push({ index: currentIndex, dueAt, endedIndex: null });
      const awaitedIds = listAwaitedIds(run, step);
      openTaskIds.push(...awaitedIds);
      ({ steps, currentIndex } = toStepsWithoutTask(steps, currentIndex));
      step = steps[currentIndex];
    }

    moments.push({ index: currentIndex, dueAt, endedIndex });
    dueAt += toPlannedMilliseconds(step);
  }

  return { steps, moments, openTaskIds };
}

export function toCurrentStepEnd(run: AnnouncedRun): number {
  const { steps, currentIndex, currentEndsAt, viewEndsAt, pausedAt } = run;
  const isWaiting = steps[currentIndex]?.waitForDone === true;
  const endsAt = Math.min(isWaiting ? Number.POSITIVE_INFINITY : currentEndsAt, viewEndsAt);
  return pausedAt === null ? endsAt : endsAt + toPauseEndsAt(run) - pausedAt;
}

function listBackgroundMoments(run: AnnouncedRun): StepMoment[] {
  const own = run.background.filter(({ hostRunId }) => hostRunId === run.runId);
  const inFirstStep = own.filter(task => task.endedAt === null && task.currentIndex === 0);
  return inFirstStep.map(task => {
    const { firstIndex } = toSentPlace(task, run);
    return { index: firstIndex, dueAt: task.startedAt, endedIndex: null };
  });
}

function listAwaitedIds({ runId }: AnnouncedRun, { entryKey, returned }: RunStep): string[] {
  const isAwaited = returned === undefined || returned.origin.runId === runId;
  return isAwaited ? [`${runId}:${entryKey}`] : [];
}

function toPlannedMilliseconds(step: RunStep | undefined): number {
  if (step === undefined) {
    return 0;
  }

  const { waitForDone, viewSecondsLeft = Number.POSITIVE_INFINITY } = step;
  const seconds = waitForDone ? viewSecondsLeft : toExpectedSeconds(step);
  return seconds * MILLISECONDS_PER_SECOND;
}
