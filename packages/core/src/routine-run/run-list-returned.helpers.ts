import { listSkippedMarks } from './background-skip.helpers';
import type { BackgroundTask } from './background-task.domain';
import {
  isTaskFinished,
  toAdoptedTasks,
  toEndedTasks,
  toReadyTasks,
  toReturnedSteps,
} from './background-task.helpers';
import { toRunPhase } from './routine-run-state.helpers';
import { toEndContents } from './run-background.helpers';
import type { RunListContext } from './run-list.domain';
import { toLastEnd, toReturnStart, withoutEnds } from './run-list-background.helpers';
import { isGoing, listShownRun } from './run-list-state.helpers';
import type { SavedRun } from './saved-run.domain';

export function isReturnedRunDue(
  { runs, startingRun, request, background }: RunListContext,
  heldTaskIds: string[]
): boolean {
  const [shown] = listShownRun(runs);
  const isLoading = shown !== undefined && toRunPhase(shown.snapshot) === 'loading';
  const isRunAhead = startingRun !== null || request !== null || isLoading;
  return !isRunAhead && !runs.some(isGoing) && listReturnable(background, heldTaskIds).length > 0;
}

export function toReturnedRuns(
  { runs, background, sleep }: Pick<RunListContext, 'runs' | 'background' | 'sleep'>,
  { runId, now, heldTaskIds }: { runId: string; now: number; heldTaskIds: string[] }
): { savedRun: SavedRun; background: BackgroundTask[] }[] {
  const allEnded = listReturnable(background, heldTaskIds);
  const lastEnd = Math.max(0, ...allEnded.map(({ endedAt }) => endedAt ?? 0));
  const allReady = toReadyTasks(allEnded);
  const othersEnd = toLastEnd(runs, runId);
  const returnStart = toReturnStart(allReady, othersEnd, sleep);
  const startedAt = Math.min(now, allReady.length > 0 ? returnStart : lastEnd);
  const ended = allEnded.filter(({ endedAt }) => (endedAt ?? 0) <= startedAt);
  const ready = toReadyTasks(ended);
  const [first] = [...ready, ...ended];

  if (first === undefined) {
    return [];
  }

  const { source, name } = first.origin;
  const adopted = toAdoptedTasks(background, first.origin, runId);
  const ends = ended.flatMap(task => task.ends);
  const finished = ended.filter(isTaskFinished);
  const playedSteps = finished.flatMap(task => task.steps);
  const areSkipped = finished.flatMap(listSkippedMarks);
  const readyIds = ready.map(({ id }) => id);
  const returning = adopted.filter(({ id }) => readyIds.includes(id)).flatMap(toReturnedSteps);
  const savedRun = {
    runId,
    source,
    name,
    timeZone: first.timeZone,
    steps: [...playedSteps, ...returning],
    currentIndex: playedSteps.length,
    skippedIndexes: areSkipped.flatMap((isSkipped, index) => (isSkipped ? [index] : [])),
    currentStartedAt: startedAt,
    isStepStarted: false,
    pausedAt: null,
    pausedMilliseconds: 0,
    runStartedAt: new Date(startedAt).toISOString(),
    ...toEndContents(ends),
    announcesStart: false,
    announcesEnd: false,
    savedAt: now,
  };
  const others = adopted.filter(({ id }) => id !== first.id);
  const endedIds = ended.map(({ id }) => id);
  const later = others.filter(({ id }) => !endedIds.includes(id));
  const waiting = others.filter(({ id }) => endedIds.includes(id));
  return [{ savedRun, background: [...later, ...withoutEnds(waiting)] }];
}

function listReturnable(background: BackgroundTask[], heldTaskIds: string[]): BackgroundTask[] {
  return toEndedTasks(background).filter(({ id }) => !heldTaskIds.includes(id));
}
