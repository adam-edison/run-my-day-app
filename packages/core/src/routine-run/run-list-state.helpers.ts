import type { RoutineRunPhase, RoutineRunState } from './routine-run.domain';
import { toRunPhase, toRunState } from './routine-run-state.helpers';
import type { ListedRun, RunListSnapshot, RunListState } from './run-list.domain';

const noRunState: Omit<RoutineRunState, 'phase' | 'background'> = {
  runId: '',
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

export function toRoutineRunState({ context, value }: RunListSnapshot): RoutineRunState {
  const { background } = context;
  const [shown] = listShownRun(context.runs);

  if (shown === undefined) {
    return { ...noRunState, background, phase: value === 'open' ? 'idle' : 'loading' };
  }

  const notes = context.runs.flatMap(run => run.snapshot.context.notes);
  return { ...toRunState(shown.snapshot), background, notes };
}

export function toRunListState({ context }: RunListSnapshot): RunListState {
  const waiting = toWaitingRuns(context.runs).filter(run => toRunPhase(run.snapshot) === 'paused');
  const waitingRuns = waiting.map(({ snapshot }) => {
    const { runId, routineId, routineName } = snapshot.context;
    return { runId, routineId, routineName };
  });
  const goingRuns = context.runs.filter(isGoing).map(({ snapshot }) => ({
    routineId: snapshot.context.routineId,
    phase: toRunPhase(snapshot),
  }));
  return { goingRuns, waitingRuns, message: context.message };
}

export function listShownRun(runs: ListedRun[]): ListedRun[] {
  const going = runs.filter(isGoing);
  return going.length > 0 ? going.slice(-1) : runs.slice(-1);
}

export function toWaitingRuns(runs: ListedRun[]): ListedRun[] {
  return runs.filter(isGoing).slice(0, -1);
}

export function isGoingPhase(phase: RoutineRunPhase): boolean {
  return phase === 'running' || phase === 'paused' || phase === 'waiting';
}

export function isGoing({ snapshot }: ListedRun): boolean {
  const phase = toRunPhase(snapshot);
  return isGoingPhase(phase);
}
