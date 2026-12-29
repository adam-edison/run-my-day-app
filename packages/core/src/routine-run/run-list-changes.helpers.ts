import { matchesState } from 'xstate';

import type { RoutineRunSnapshot } from './routine-run.domain';
import { toRunPhase } from './routine-run-state.helpers';
import type {
  ListedRun,
  RunListContext,
  RunListEvent,
  RunListPieceInput,
  RunMessage,
} from './run-list.domain';
import { hasRunsElsewhere } from './run-list-moves.helpers';
import { isGoing, listShownRun } from './run-list-state.helpers';

export function listRequestedRun({ context, event }: RunListPieceInput): ListedRun[] {
  const going = context.runs.filter(isGoing);

  if (event.type === 'runResumed') {
    return going.filter(run => run.snapshot.context.runId === event.runId);
  }

  return event.type === 'runRequested'
    ? going.filter(run => run.snapshot.context.routineId === event.routineId)
    : [];
}

export function isStarting({ context, event }: RunListPieceInput): boolean {
  const [shown] = listShownRun(context.runs);
  const loading = context.startingRun ?? shown;
  return (
    event.type === 'runRequested' &&
    loading !== undefined &&
    toRunPhase(loading.snapshot) === 'loading' &&
    loading.snapshot.context.routineId === event.routineId
  );
}

export function isOccupied({ context }: RunListPieceInput): boolean {
  const [shown] = listShownRun(context.runs);
  const isShownLoading = shown !== undefined && toRunPhase(shown.snapshot) === 'loading';
  const isStartingRun = isShownLoading || context.startingRun !== null;
  return isStartingRun || hasRunsElsewhere(context) || context.runs.some(isGoing);
}

export function isReadBeforeMove({ context, event }: RunListPieceInput): boolean {
  if (event.type !== 'runsRead' || event.elsewhere === null) {
    return false;
  }

  return event.elsewhere.takenAt <= context.movedFromTakenAt;
}

export function isRequestElsewhere({ context, event }: RunListPieceInput): boolean {
  const { request } = context;

  if (event.type !== 'runsRead' || request === null) {
    return false;
  }

  const runs = event.elsewhere?.runs ?? [];
  return request.type === 'runHere'
    ? runs.some(run => run.runId === request.runId)
    : runs.some(run => run.routineId === request.routineId);
}

export function toMovedRequests(context: RunListContext): RunListEvent[] {
  const { request } = context;

  if (request?.type === 'runHere') {
    const resumed = { type: 'runResumed', runId: request.runId } as const;
    return listRequestedRun({ context, event: resumed }).map(() => resumed);
  }

  if (request?.type !== 'runRequested') {
    return [];
  }

  const isListed = listRequestedRun({ context, event: request }).length > 0;
  return [isListed ? request : { ...request, type: 'startConfirmed' }];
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

  if (before.actor !== after.actor && before.actor.id === changedId) {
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

  if (phase === 'loading') {
    return { runs, startingRun: starting, message };
  }

  if (phase === 'loadFailed' || phase === 'notFound') {
    return { runs, startingRun: null, message: { type: phase } };
  }

  if (phase === 'complete') {
    const { routineName } = starting.snapshot.context;
    const nothingPlays = { type: 'nothingPlays', routineName } as const;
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
  const justEnded = updated.filter(
    (run, index) => !isGoing(run) && runs.slice(index, index + 1).some(isGoing)
  );
  return [...updated.filter(run => !justEnded.includes(run)), ...justEnded];
}

function toEndedMessage(ended: RoutineRunSnapshot, waiting: ListedRun): RunMessage {
  return {
    type: 'runEnded',
    routineName: ended.context.routineName,
    outcome: toRunPhase(ended) === 'stopped' ? 'stopped' : 'complete',
    waitingName: waiting.snapshot.context.routineName,
  };
}
