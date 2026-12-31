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
import type { StepRunRecord } from './run-record.domain';
import type { RunStep } from './run-step.domain';
import type { SavedRun } from './saved-run.domain';
import { toRunPhase } from './routine-run-state.helpers';
import { listPlacedKeys, listStartedKeys, toEndContents } from './run-background.helpers';
import type { ListedRun, RunListContext } from './run-list.domain';
import { isGoing, listShownRun } from './run-list-state.helpers';
import { toCurrentEndsAt } from './run-time.helpers';
import { isStepRunOf } from './step-run-place.helpers';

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
}: Pick<RunListContext, 'runs' | 'background' | 'elsewhere'>): string[] {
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
    const runId = run.actor.id;
    const { context } = run.actor.getSnapshot();
    const ready = run === going.at(-1) ? listReturningTasks(background, context) : [];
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
    const hosted = background.filter(task => task.hostRunId === runId);
    const skippedStepRuns = hosted.flatMap(listSkippedStepRuns);
    const returningIds = ready.map(({ id }) => id);
    const placedKeys = listPlacedKeys(context);
    const isKept =
      ends.length === 0 &&
      skippedStepRuns.length === 0 &&
      isSameList(placedKeys, returningIds) &&
      isSameList(context.awayTaskIds, awayTaskIds);
    const returning = ready.flatMap(toReturnedSteps);
    const placement = { ends, skippedStepRuns, returning, awayTaskIds, stoppedTaskIds };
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
  background: BackgroundTask[],
  { runId, now }: { runId: string; now: number }
): { savedRun: SavedRun; background: BackgroundTask[] }[] {
  const ready = toReadyTasks(background);
  const ended = toEndedTasks(background);
  const [first] = [...ready, ...ended];

  if (first === undefined) {
    return [];
  }

  const { source, name } = first.origin;
  const adopted = toAdoptedTasks(background, first.origin, runId);
  const startedAt = ready.length > 0 ? now : (ended.at(-1)?.endedAt ?? now);
  const ends = ended.flatMap(task => task.ends);
  const finished = ended.filter(isTaskFinished);
  const playedSteps = finished.flatMap(task => task.steps);
  const areSkipped = finished.flatMap(listSkippedMarks);
  const returning = toReadyTasks(adopted).flatMap(toReturnedSteps);
  const savedRun = {
    runId,
    source,
    name,
    timeZone: first.timeZone,
    steps: [...playedSteps, ...returning],
    currentIndex: playedSteps.length,
    skippedIndexes: areSkipped.flatMap((isSkipped, index) => (isSkipped ? [index] : [])),
    currentStartedAt: startedAt,
    pausedAt: null,
    pausedMilliseconds: 0,
    runStartedAt: new Date(startedAt).toISOString(),
    ...toEndContents(ends),
    announcesStart: false,
    announcesEnd: false,
    savedAt: now,
  };
  const others = adopted.filter(({ id }) => id !== first.id);
  const counting = others.filter(({ endedAt }) => endedAt === null);
  const waiting = others.filter(({ endedAt }) => endedAt !== null);
  return [{ savedRun, background: [...counting, ...withoutEnds(waiting)] }];
}

function listReturningTasks(
  background: BackgroundTask[],
  context: RoutineRunContext
): BackgroundTask[] {
  const step = context.steps[context.currentIndex];
  const isEndOpen =
    step === undefined || step.waitForDone || !context.isStepStarted || context.pausedAt !== null;
  const endsAt = isEndOpen ? Number.POSITIVE_INFINITY : toCurrentEndsAt(context);
  return toReadyTasks(background).filter(({ endedAt }) => (endedAt ?? 0) <= endsAt);
}

function isRecordedIn({ origin }: BackgroundTask, run: ListedRun, going: ListedRun[]): boolean {
  const own = going.find(({ actor }) => actor.id === origin.runId);
  return run === (own ?? going.at(-1));
}

function listSkippedStepRuns({ ends }: BackgroundTask): StepRunRecord[] {
  return ends.map(({ stepRun }) => stepRun).filter(({ outcome }) => outcome === 'skipped');
}

function listSkippedMarks(task: BackgroundTask): boolean[] {
  const skipped = listSkippedStepRuns(task);
  return task.steps.map(step => skipped.some(stepRun => isStepRunOf(step, stepRun)));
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
