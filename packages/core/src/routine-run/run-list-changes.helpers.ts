import { matchesState } from 'xstate';

import type { RoutineRunSnapshot, SavedRun } from './routine-run.domain';
import { toRunEnding, toRunPhase, toRunState } from './routine-run-state.helpers';
import type { ListedRun, RunListContext, RunListPieceInput, RunMessage } from './run-list.domain';
import { isGoing, listShownRun } from './run-list-state.helpers';

export function toRunsInPauseOrder(runs: SavedRun[]): SavedRun[] {
  return [...runs].sort((one, other) => toPauseOrder(one) - toPauseOrder(other));
}

export function listRequestedRun({ context, event }: RunListPieceInput): ListedRun[] {
  const going = context.runs.filter(isGoing);

  if (event.type === 'runResumed') {
    return going.filter(run => run.snapshot.context.runId === event.runId);
  }

  return event.type === 'runRequested'
    ? going.filter(run => run.snapshot.context.source.id === event.source.id)
    : [];
}

export function isStarting({ context, event }: RunListPieceInput): boolean {
  const [shown] = listShownRun(context.runs);
  const loading = context.startingRun ?? shown;
  return (
    event.type === 'runRequested' &&
    loading !== undefined &&
    toRunPhase(loading.snapshot) === 'loading' &&
    loading.snapshot.context.source.id === event.source.id
  );
}

export function isOccupied({ context }: RunListPieceInput): boolean {
  const [shown] = listShownRun(context.runs);
  const isShownLoading = shown !== undefined && toRunPhase(shown.snapshot) === 'loading';
  return isShownLoading || context.startingRun !== null || context.runs.some(isGoing);
}

export function isPlainPaused({ actor }: ListedRun): boolean {
  const { pausedAt, pauseSeconds } = actor.getSnapshot().context;
  return pausedAt !== null && pauseSeconds === null;
}

export function isSettled({ snapshot }: ListedRun): boolean {
  if (typeof snapshot.value === 'string') {
    return true;
  }

  return snapshot.value.active.logging === 'recorded' && snapshot.context.saves.length === 0;
}

export function isRunChanged(
  { runs }: RunListContext,
  changedId: string,
  { context, value }: RoutineRunSnapshot
): boolean {
  return runs.some(
    ({ actor, snapshot }) =>
      actor.id === changedId &&
      (snapshot.context !== context || !matchesState(value, snapshot.value))
  );
}

export function toChangedRuns(
  { runs, message }: RunListContext,
  changedId: string,
  snapshot: RoutineRunSnapshot
): Pick<RunListContext, 'runs' | 'message'> {
  const changedRuns = toUpdatedRuns(runs, changedId, snapshot);
  const [before] = listShownRun(runs);
  const [after] = listShownRun(changedRuns);

  if (before === undefined || after === undefined) {
    return { runs: changedRuns, message };
  }

  const isWaitingForTask = toRunPhase(after.snapshot) === 'waiting';

  if (before.actor !== after.actor && before.actor.id === changedId && !isWaitingForTask) {
    return { runs: changedRuns, message: toEndedMessage(snapshot, after) };
  }

  const isWaitingOver = message?.type === 'runEnded' && toRunPhase(after.snapshot) !== 'paused';
  return { runs: changedRuns, message: isWaitingOver ? null : message };
}

export function toStartedRuns(
  { runs, message }: RunListContext,
  starting: ListedRun
): Pick<RunListContext, 'runs' | 'startingRun' | 'message'> {
  const phase = toRunPhase(starting.snapshot);
  const { source, name } = starting.snapshot.context;

  if (phase === 'loading') {
    return { runs, startingRun: starting, message };
  }

  if (phase === 'loadFailed' || phase === 'notFound') {
    return { runs, startingRun: null, message: { type: phase, sourceType: source.type } };
  }

  if (phase === 'complete') {
    const nothingPlays = { type: 'nothingPlays', sourceType: source.type, name } as const;
    return { runs: [starting, ...runs], startingRun: null, message: nothingPlays };
  }

  return { runs: [...runs, starting], startingRun: null, message: null };
}

function toUpdatedRuns(
  runs: ListedRun[],
  changedId: string,
  snapshot: RoutineRunSnapshot
): ListedRun[] {
  const updated = runs.map(run => (run.actor.id === changedId ? { ...run, snapshot } : run));
  const justEnded = updated.filter((run, index) => {
    const [before] = runs.slice(index, index + 1).filter(isGoing);
    return before !== undefined && !isGoing(run) && !isEndedByOtherStop(before, run);
  });
  return [...updated.filter(run => !justEnded.includes(run)), ...justEnded];
}

function isEndedByOtherStop(before: ListedRun, { snapshot }: ListedRun): boolean {
  const isStopped = toRunPhase(snapshot) === 'stopped';
  return isStopped && isWaiting(before) && snapshot.context.stoppedTaskIds.length > 0;
}

function isWaiting({ snapshot }: ListedRun): boolean {
  return toRunPhase(snapshot) === 'waiting';
}

function toPauseOrder({ pausedAt, steps, currentIndex, currentStartedAt }: SavedRun): number {
  const isWaiting = currentIndex >= steps.length;
  return isWaiting ? currentStartedAt : (pausedAt ?? Number.MAX_SAFE_INTEGER);
}

function toEndedMessage(ended: RoutineRunSnapshot, waiting: ListedRun): RunMessage {
  const state = toRunState(ended);
  return {
    type: 'runEnded',
    name: ended.context.name,
    outcome: toRunEnding(state),
    waitingName: waiting.snapshot.context.name,
  };
}
