import type { RoutineRunState } from './routine-run.domain';
import { toRunPhase, toRunState } from './routine-run-state.helpers';
import type { ListedRun, ListedRunState, RunListSnapshot, RunListState } from './run-list.domain';

const noRunState: Omit<RoutineRunState, 'phase'> = {
  routineId: '',
  routineName: '',
  steps: [],
  currentIndex: 0,
  skippedIndexes: [],
  currentStartedAt: 0,
  currentCountsFrom: 0,
  currentEndsAt: 0,
  pausedAt: null,
  pauseSeconds: null,
  isOvertime: false,
  timeZone: '',
  notes: [],
};

export function toRoutineRunState({ context, value }: RunListSnapshot): RoutineRunState {
  const [shown] = listShownRun(context.runs);

  if (shown === undefined) {
    return { ...noRunState, phase: value === 'open' ? 'idle' : 'loading' };
  }

  const notes = context.runs.flatMap(run => run.snapshot.context.notes);
  return { ...toRunState(shown.snapshot), notes };
}

export function listRunStates({ context }: RunListSnapshot): ListedRunState[] {
  return context.runs.map(({ snapshot }) => ({
    runId: snapshot.context.runId,
    state: toRunState(snapshot),
  }));
}

export function toRunListState({ context }: RunListSnapshot): RunListState {
  const waiting = toWaitingRuns(context.runs);
  const waitingRuns = waiting.map(({ snapshot }) => {
    const { runId, routineId, routineName } = snapshot.context;
    return { runId, routineId, routineName };
  });
  return { waitingRuns, message: context.message };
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
