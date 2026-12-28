import type { BackgroundTask, TaskPlacement } from './background-task.domain';
import {
  toAdoptedTasks,
  toBackgroundSteps,
  toReadyTasks,
  toReturnedSteps,
} from './background-task.helpers';
import type { SavedRun } from './routine-run.domain';
import { toRunPhase } from './routine-run-state.helpers';
import { listPlacedKeys, listStartedKeys } from './run-background.helpers';
import type { ListedRun, RunListContext } from './run-list.domain';
import { isGoing, listShownRun } from './run-list-state.helpers';

const LONGEST_TIMER_MILLISECONDS = 2_147_483_647;

export function listBackgroundDelays(background: BackgroundTask[], now: number): number[] {
  const [first] = toBackgroundSteps({ background });
  const timeLeft = first === undefined ? [] : [Math.max(0, first.endsAt - now)];
  return timeLeft.map(milliseconds => Math.min(milliseconds, LONGEST_TIMER_MILLISECONDS));
}

export function listRecordingRun(
  runs: ListedRun[],
  { origin }: Pick<BackgroundTask, 'origin'>
): ListedRun[] {
  const going = runs.filter(isGoing);
  const started = going.filter(run => run.actor.id === origin.runId);
  return started.length > 0 ? started : going.slice(-1);
}

export function toUnstartedTasks({
  runs,
  background,
}: Pick<RunListContext, 'runs' | 'background'>): BackgroundTask[] {
  const startedKeys = runs.filter(isGoing).flatMap(({ actor }) => {
    const { context } = actor.getSnapshot();
    return listStartedKeys(context);
  });
  return background.filter(({ id }) => !startedKeys.includes(id));
}

export function listChangedPlacements({
  runs,
  background,
}: Pick<RunListContext, 'runs' | 'background'>): (TaskPlacement & Pick<ListedRun, 'actor'>)[] {
  const going = runs.filter(isGoing);
  return going.flatMap(run => {
    const isShown = run === going.at(-1);
    const ready = isShown ? toReadyTasks(background) : [];
    const awaited = background.filter(
      task => task.origin.runId === run.actor.id && !ready.includes(task)
    );
    const others = going.filter(other => other !== run);
    const playedElsewhere = others.flatMap(other => listPlayedKeys(other, run.actor.id));
    const awayTaskIds = [...new Set([...awaited.map(({ id }) => id), ...playedElsewhere])];
    const returningIds = ready.map(({ id }) => id);
    const { context } = run.actor.getSnapshot();
    const placedKeys = listPlacedKeys(context);
    const isKept =
      isSameList(placedKeys, returningIds) && isSameList(context.awayTaskIds, awayTaskIds);
    const returning = ready.flatMap(toReturnedSteps);
    return isKept ? [] : [{ actor: run.actor, returning, awayTaskIds }];
  });
}

export function isReturnedRunDue({
  runs,
  startingRun,
  request,
  background,
}: RunListContext): boolean {
  const [shown] = listShownRun(runs);
  const isLoading = shown !== undefined && toRunPhase(shown.snapshot) === 'loading';
  const isRunAhead = startingRun !== null || request !== null || isLoading;
  return !isRunAhead && !runs.some(isGoing) && toReadyTasks(background).length > 0;
}

export function toReturnedRuns(
  background: BackgroundTask[],
  { runId, now }: { runId: string; now: number }
): { savedRun: SavedRun; background: BackgroundTask[] }[] {
  const [first] = toReadyTasks(background);

  if (first === undefined) {
    return [];
  }

  const { routineId, routineName } = first.origin;
  const adopted = toAdoptedTasks(background, first.origin, runId);
  const savedRun = {
    runId,
    routineId,
    routineName,
    timeZone: first.timeZone,
    steps: toReadyTasks(adopted).flatMap(toReturnedSteps),
    currentIndex: 0,
    currentStartedAt: now,
    pausedAt: null,
    pausedMilliseconds: 0,
    runStartedAt: new Date(now).toISOString(),
    stepRuns: [],
    saves: [],
    savedAt: now,
  };
  return [{ savedRun, background: adopted.filter(({ id }) => id !== first.id) }];
}

function listPlayedKeys({ actor }: ListedRun, originRunId: string): string[] {
  const { steps, currentIndex } = actor.getSnapshot().context;
  const left = steps.slice(currentIndex);
  const played = left.filter(({ returned }) => returned?.origin.runId === originRunId);
  return played.map(({ entryKey }) => entryKey);
}

function isSameList(ones: string[], others: string[]): boolean {
  return ones.length === others.length && ones.every(one => others.includes(one));
}
