import type { RoutineRunState } from './routine-run.domain';
import type { RunningDevice } from '../running-device/running-device.domain';
import { toRunPhase, toRunState } from './routine-run-state.helpers';
import type { ListedRun, RunElsewhere, RunListSnapshot, RunListState } from './run-list.domain';
import { toRunsInPauseOrder } from './saved-run.helpers';

const noRunState: Omit<RoutineRunState, 'phase'> = {
  routineId: '',
  routineName: '',
  steps: [],
  currentIndex: 0,
  skippedIndexes: [],
  currentCountsFrom: 0,
  currentEndsAt: 0,
  pausedAt: null,
  pauseSeconds: null,
  isOvertime: false,
  timeZone: '',
  notes: [],
};

export function toRoutineRunState(snapshot: RunListSnapshot): RoutineRunState {
  const { context } = snapshot;
  const [shown] = listShownRun(context.runs);
  const isSettled = snapshot.matches({ open: 'settled' });
  const isStartMoving = !isSettled && context.request?.type === 'runRequested';

  if (shown === undefined || isStartMoving) {
    return { ...noRunState, phase: isSettled ? 'idle' : 'loading' };
  }

  const notes = context.runs.flatMap(run => run.snapshot.context.notes);
  return { ...toRunState(shown.snapshot), notes };
}

export function toRunListState(snapshot: RunListSnapshot): RunListState {
  const { context } = snapshot;
  const waiting = toWaitingRuns(context.runs);
  const waitingRuns = waiting.map(({ snapshot }) => {
    const { runId, routineId, routineName } = snapshot.context;
    return { runId, routineId, routineName };
  });
  const { phase } = toRoutineRunState(snapshot);
  const [runElsewhere = null] = listRunElsewhere(context.elsewhere);
  const isStartLoading = phase === 'loading' && context.request?.type !== 'runHere';
  return {
    waitingRuns,
    runElsewhere: isStartLoading ? null : runElsewhere,
    hasOtherRunningDevice: context.elsewhere !== null,
    message: context.message,
  };
}

export function listShownRun(runs: ListedRun[]): ListedRun[] {
  const going = runs.filter(isGoing);
  return going.length > 0 ? going.slice(-1) : runs.slice(-1);
}

export function toWaitingRuns(runs: ListedRun[]): ListedRun[] {
  return runs.filter(isGoing).slice(0, -1);
}

export function isGoing({ snapshot }: ListedRun): boolean {
  const phase = toRunPhase(snapshot);
  return phase === 'running' || phase === 'paused';
}

function listRunElsewhere(elsewhere: RunningDevice | null): RunElsewhere[] {
  const newestFirst = toRunsInPauseOrder(elsewhere?.runs ?? []).reverse();
  const pausedRoutineNames = newestFirst.slice(1).map(run => run.routineName);
  return newestFirst.slice(0, 1).map(({ routineName, pausedAt }) => ({
    routineName,
    isPaused: pausedAt !== null,
    pausedRoutineNames,
  }));
}
