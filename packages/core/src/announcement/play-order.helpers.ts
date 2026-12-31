import { toSentPlace, toStepsWithoutTask } from '../routine-run/background-task.helpers';
import type { RunStep } from '../routine-run/run-step.domain';
import { toPauseEndsAt } from '../routine-run/run-pause.helpers';
import { toSecondsNeeded } from '../routine-run/run-time.helpers';
import type { AnnouncedRun, PlayOrder, StepMoment } from './announcement.domain';

const MILLISECONDS_PER_SECOND = 1000;

export function toPlayOrder(run: AnnouncedRun): PlayOrder {
  const current = { index: run.currentIndex, dueAt: run.currentStartedAt, endedIndex: null };
  const moments: StepMoment[] = [...listBackgroundMoments(run), current];
  const openTaskIds = [...run.openTaskIds];
  let { steps, currentIndex } = run;
  const endAfterPause = toEndAfterPause(run);
  let dueAt = toStepEnd(steps[currentIndex], endAfterPause);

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
    const neededSeconds = step === undefined ? 0 : toSecondsNeeded(step);
    dueAt = toStepEnd(step, dueAt + neededSeconds * MILLISECONDS_PER_SECOND);
  }

  return { steps, moments, openTaskIds };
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

function toStepEnd(step: RunStep | undefined, endsAt: number): number {
  return step?.waitForDone === true ? Number.POSITIVE_INFINITY : endsAt;
}

function toEndAfterPause(run: AnnouncedRun): number {
  const { currentEndsAt, pausedAt } = run;
  return pausedAt === null ? currentEndsAt : currentEndsAt + toPauseEndsAt(run) - pausedAt;
}
