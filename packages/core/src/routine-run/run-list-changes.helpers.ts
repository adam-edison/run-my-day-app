import { matchesState } from 'xstate';

import type { RoutineRunSnapshot } from './routine-run.domain';
import { toRunEnding, toRunPhase, toRunState } from './routine-run-state.helpers';
import type {
  ListedRun,
  RunListContext,
  RunListEvent,
  RunListPieceInput,
  RunMessage,
} from './run-list.domain';
import { hasRunsElsewhere } from './run-list-moves.helpers';
import { isGoing, listShownRun, toWaitingRuns } from './run-list-state.helpers';
import type { RunStep } from './run-step.domain';
import { toStoppedSteps } from './run-view-stop.helpers';

const SHORTEST_PRESS_PAUSE_MILLISECONDS = 300;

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
  const isStartingRun = isShownLoading || context.startingRun !== null;
  return isStartingRun || hasRunsElsewhere(context) || context.runs.some(isGoing);
}

export function isPressedAgain({ context, event }: RunListPieceInput): boolean {
  if (!('pressedAt' in event) || event.pressedAt === undefined || context.lastPressedAt === null) {
    return false;
  }

  const pause = event.pressedAt - context.lastPressedAt;
  return pause >= 0 && pause < SHORTEST_PRESS_PAUSE_MILLISECONDS;
}

export function isReadBeforeMove({ context, event }: RunListPieceInput): boolean {
  if (event.type !== 'runsRead' || event.elsewhere === null) {
    return false;
  }

  return event.elsewhere.takenAt <= context.movedFromTakenAt;
}

export function isRequestElsewhere({ context, event }: RunListPieceInput): boolean {
  const { blocksElsewhere, request } = context;

  if (event.type !== 'runsRead' || request === null) {
    return false;
  }

  const runs = event.elsewhere?.runs ?? [];
  return request.type === 'runHere'
    ? [...runs, ...blocksElsewhere.waiting].some(run => run.runId === request.runId)
    : runs.some(run => run.source.id === request.source.id);
}

export function toMovedRequests(context: RunListContext): RunListEvent[] {
  const { request } = context;

  if (request?.type === 'runHere') {
    const { runId } = request;
    const going = context.runs.filter(isGoing).map(run => run.snapshot.context);
    const requested = going.filter(run => run.runId === runId || run.block?.eventId === runId);
    return requested.map(run => ({ type: 'runResumed', runId: run.runId }));
  }

  if (request?.type !== 'runRequested') {
    return [];
  }

  const isListed = listRequestedRun({ context, event: request }).length > 0;
  return [isListed ? request : { ...request, type: 'startConfirmed' }];
}

export function listRunsToPause({
  runs,
  runIdsToPause,
}: Pick<RunListContext, 'runs' | 'runIdsToPause'>): ListedRun[] {
  const waiting = toWaitingRuns(runs);
  const inSleep = listShownRun(runs).filter(
    run => runIdsToPause.includes(run.actor.id) && isInStep(run)
  );
  return [...waiting, ...inSleep].filter(run => !isPlainPaused(run));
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

  const endedSteps = after.actor.id === changedId ? listEndedSteps(runs, snapshot) : [];
  return { runs: changedRuns, ...toKeptMessage(message, endedSteps, after) };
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

function isPlainPaused({ actor }: ListedRun): boolean {
  const { pausedAt, pauseSeconds } = actor.getSnapshot().context;
  return pausedAt !== null && pauseSeconds === null;
}

function isInStep({ actor }: ListedRun): boolean {
  const snapshot = actor.getSnapshot();
  const phase = toRunPhase(snapshot);
  return phase === 'running' || phase === 'paused';
}

function toKeptMessage(
  message: RunMessage | null,
  endedSteps: RunStep[],
  shown: ListedRun
): Pick<RunListContext, 'message'> {
  const [stopped] = isGoing(shown) ? endedSteps.flatMap(toStoppedSteps).slice(-1) : [];

  if (stopped !== undefined) {
    return { message: { type: 'stepStopped', ...stopped } };
  }

  const isWaitingOver = message?.type === 'runEnded' && toRunPhase(shown.snapshot) !== 'paused';
  const isStopOver = message?.type === 'stepStopped' && endedSteps.length > 0;
  return { message: isWaitingOver || isStopOver ? null : message };
}

function listEndedSteps(runs: ListedRun[], { context }: RoutineRunSnapshot): RunStep[] {
  const { runId, steps, currentIndex } = context;
  const changed = runs.filter(run => run.snapshot.context.runId === runId);
  return changed.flatMap(({ snapshot }) =>
    steps.slice(snapshot.context.currentIndex, currentIndex)
  );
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

function toEndedMessage(ended: RoutineRunSnapshot, waiting: ListedRun): RunMessage {
  const state = toRunState(ended);
  return {
    type: 'runEnded',
    name: ended.context.name,
    outcome: toRunEnding(state),
    waitingName: waiting.snapshot.context.name,
  };
}
