import type { RunningDevice } from '../running-device/running-device.domain';
import type { BackgroundTask, TaskPlacement } from './background-task.domain';
import { toBackgroundSteps } from './background-step.helpers';
import {
  isTaskFinished,
  toAdoptedTasks,
  toEndedTasks,
  toReadyTasks,
  toReturnedSteps,
} from './background-task.helpers';
import type { RoutineRunContext } from './routine-run.domain';
import type { RunStep } from './run-step.domain';
import type { SavedRun } from './saved-run.domain';
import { toRunPhase } from './routine-run-state.helpers';
import { listPlacedKeys, listStartedKeys, toEndContents } from './run-background.helpers';
import type { ListedRun, RunListContext } from './run-list.domain';
import { isGoing, listShownRun } from './run-list-state.helpers';
import { toCurrentEndsAt } from './run-time.helpers';

const LONGEST_TIMER_MILLISECONDS = 2_147_483_647;

export function listBackgroundDelays(background: BackgroundTask[], now: number): number[] {
  const [first] = toBackgroundSteps({ background });
  const timeLeft = first === undefined ? [] : [Math.max(0, first.endsAt - now)];
  return timeLeft.map(milliseconds => Math.min(milliseconds, LONGEST_TIMER_MILLISECONDS));
}

export function toRecordedTasks({
  runs,
  background,
}: Pick<RunListContext, 'runs' | 'background'>): BackgroundTask[] {
  return runs.some(isGoing) ? withoutEnds(background) : background;
}

export function listBusyTaskIds({
  runs,
  background,
  elsewhere,
}: Pick<RunListContext, 'runs' | 'background'> & {
  elsewhere: Pick<RunningDevice, 'runs' | 'background'> | null;
}): string[] {
  const tasks = [...background, ...(elsewhere?.background ?? [])];
  const inBackground = tasks.flatMap(task => task.steps.slice(task.currentIndex));
  const goingHere = runs.filter(isGoing).map(({ actor }) => actor.getSnapshot().context);
  const going = [...goingHere, ...(elsewhere?.runs ?? [])];
  const returned = going.flatMap(listReturnedSteps);
  return [...inBackground, ...returned].map(({ taskId }) => taskId);
}

export function toUnstartedTasks({
  runs,
  background,
}: Pick<RunListContext, 'runs' | 'background'>): BackgroundTask[] {
  const startedKeys = runs.flatMap(({ actor }) => {
    const { context } = actor.getSnapshot();
    const isInterrupted = context.stepRuns.at(-1)?.outcome === 'interrupted';
    return listStartedKeys({ ...context, isStepStarted: context.isStepStarted || isInterrupted });
  });
  return background.filter(({ id }) => !startedKeys.includes(id));
}

export function listChangedPlacements(
  { runs, background }: Pick<RunListContext, 'runs' | 'background'>,
  now: number
): (TaskPlacement & Pick<ListedRun, 'actor'>)[] {
  const going = runs.filter(isGoing);
  return going.flatMap(run => {
    const runId = run.actor.id;
    const { context } = run.actor.getSnapshot();
    const othersEnd = toLastEnd(runs, runId);
    const freeFrom = Math.max(context.currentStartedAt, othersEnd);
    const returnStart = toReturnStart(background, freeFrom);
    const startsAt = Math.min(now, returnStart);
    const ready = run === going.at(-1) ? listReturningTasks(background, context, startsAt) : [];
    const awaited = background.filter(
      task => task.origin.runId === runId && !ready.includes(task) && !isTaskFinished(task)
    );
    const others = going.filter(other => other !== run);
    const playedElsewhere = others.flatMap(other => listPlayedKeys(other, runId));
    const awayTaskIds = [...new Set([...awaited.map(({ id }) => id), ...playedElsewhere])];
    const stopped = runs.filter(({ snapshot }) => toRunPhase(snapshot) === 'stopped');
    const stoppedKeys = stopped.flatMap(other => listPlayedKeys(other, runId));
    const stoppedTaskIds = context.awayTaskIds.filter(
      id => stoppedKeys.includes(id) && !awayTaskIds.includes(id)
    );
    const recorded = background.filter(task => isRecordedIn(task, run, going));
    const ends = recorded.flatMap(task => task.ends);
    const returningIds = ready.map(({ id }) => id);
    const placedKeys = listPlacedKeys(context);
    const isKept =
      ends.length === 0 &&
      isSameList(placedKeys, returningIds) &&
      isSameList(context.awayTaskIds, awayTaskIds);
    const returning = ready.flatMap(toReturnedSteps);
    const placement = { ends, returning, startsAt, awayTaskIds, stoppedTaskIds };
    return isKept ? [] : [{ actor: run.actor, ...placement }];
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
  return !isRunAhead && !runs.some(isGoing) && toEndedTasks(background).length > 0;
}

export function toReturnedRuns(
  { runs, background }: Pick<RunListContext, 'runs' | 'background'>,
  { runId, now }: { runId: string; now: number }
): { savedRun: SavedRun; background: BackgroundTask[] }[] {
  const allEnded = toEndedTasks(background);
  const lastEnd = Math.max(0, ...allEnded.map(({ endedAt }) => endedAt ?? 0));
  const hasReadyTask = toReadyTasks(background).length > 0;
  const othersEnd = toLastEnd(runs, runId);
  const returnStart = toReturnStart(background, othersEnd);
  const startedAt = Math.min(now, hasReadyTask ? returnStart : lastEnd);
  const ended = allEnded.filter(({ endedAt }) => (endedAt ?? 0) <= startedAt);
  const ready = toReadyTasks(ended);
  const [first] = [...ready, ...ended];

  if (first === undefined) {
    return [];
  }

  const { source, name } = first.origin;
  const adopted = toAdoptedTasks(background, first.origin, runId);
  const ends = ended.flatMap(task => task.ends);
  const playedSteps = ended.filter(isTaskFinished).flatMap(task => task.steps);
  const readyIds = ready.map(({ id }) => id);
  const returning = adopted.filter(({ id }) => readyIds.includes(id)).flatMap(toReturnedSteps);
  const savedRun = {
    runId,
    source,
    name,
    timeZone: first.timeZone,
    steps: [...playedSteps, ...returning],
    currentIndex: playedSteps.length,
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

function listReturningTasks(
  background: BackgroundTask[],
  context: RoutineRunContext,
  startsAt: number
): BackgroundTask[] {
  const lastReturn = toLastReturn(context, startsAt);
  return toReadyTasks(background).filter(({ endedAt }) => (endedAt ?? 0) <= lastReturn);
}

function toLastReturn(context: RoutineRunContext, startsAt: number): number {
  const step = context.steps[context.currentIndex];

  if (step === undefined) {
    return context.block === null ? startsAt : Number.POSITIVE_INFINITY;
  }

  const isEndOpen = step.waitForDone || !context.isStepStarted || context.pausedAt !== null;
  return isEndOpen ? Number.POSITIVE_INFINITY : toCurrentEndsAt(context);
}

function toReturnStart(background: BackgroundTask[], freeFrom: number): number {
  const [first] = toReadyTasks(background);
  return Math.max(freeFrom, first?.endedAt ?? 0);
}

function toLastEnd(runs: ListedRun[], runId: string): number {
  const others = runs.filter(({ actor }) => actor.id !== runId);
  const ends = others.map(({ actor }) => {
    const { currentStartedAt, pausedAt } = actor.getSnapshot().context;
    return pausedAt ?? currentStartedAt;
  });
  return Math.max(0, ...ends);
}

function isRecordedIn({ origin }: BackgroundTask, run: ListedRun, going: ListedRun[]): boolean {
  const own = going.find(({ actor }) => actor.id === origin.runId);
  return run === (own ?? going.at(-1));
}

function withoutEnds(background: BackgroundTask[]): BackgroundTask[] {
  const unfinished = background.filter(task => !isTaskFinished(task));
  return unfinished.map(task => (task.ends.length === 0 ? task : { ...task, ends: [] }));
}

function listReturnedSteps({
  steps,
  currentIndex,
}: Pick<SavedRun, 'steps' | 'currentIndex'>): RunStep[] {
  return steps.slice(currentIndex).filter(({ returned }) => returned !== undefined);
}

function listPlayedKeys({ actor }: ListedRun, originRunId: string): string[] {
  const { context } = actor.getSnapshot();
  const played = listReturnedSteps(context).filter(
    ({ returned }) => returned?.origin.runId === originRunId
  );
  return played.map(({ entryKey }) => entryKey);
}

function isSameList(ones: string[], others: string[]): boolean {
  return ones.length === others.length && ones.every(one => others.includes(one));
}
