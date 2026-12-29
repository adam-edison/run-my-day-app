import type { RoutineRunState } from './routine-run.domain';
import type { RunningDevice } from '../running-device/running-device.domain';
import { toRunPhase, toRunState } from './routine-run-state.helpers';
import type {
  GoingRun,
  ListedRun,
  RunElsewhere,
  RunListSnapshot,
  RunListState,
} from './run-list.domain';
import { toRunsInPauseOrder } from './saved-run.helpers';

const noRunState: Omit<RoutineRunState, 'phase'> = {
  source: { type: 'routine', id: '' },
  name: '',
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
    const { runId, source, name } = snapshot.context;
    return { runId, source, name };
  });
  const { phase } = toRoutineRunState(snapshot);
  const isStartLoading = phase === 'loading' && context.request?.type !== 'runHere';
  return {
    waitingRuns,
    runsElsewhere: isStartLoading ? [] : toRunsElsewhere(context.elsewhere),
    hasOtherRunningDevice: context.elsewhere !== null,
    message: context.message,
  };
}

export function listGoingRuns({ context }: RunListSnapshot): GoingRun[] {
  return context.runs.filter(isGoing).map(({ snapshot }) => ({
    runId: snapshot.context.runId,
    isPaused: toRunPhase(snapshot) === 'paused',
  }));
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

function toRunsElsewhere(elsewhere: RunningDevice | null): RunElsewhere[] {
  const newestFirst = toRunsInPauseOrder(elsewhere?.runs ?? []).reverse();
  return newestFirst.map(({ runId, name, pausedAt }) => ({
    runId,
    name,
    isPaused: pausedAt !== null,
  }));
}
