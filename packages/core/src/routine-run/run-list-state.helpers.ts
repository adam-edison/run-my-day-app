import type { RoutineRunPhase, RoutineRunState } from './routine-run.domain';
import { toRunPhase, toRunState } from './routine-run-state.helpers';
import type {
  GoingRun,
  ListedRun,
  ListedRunState,
  RunListSnapshot,
  RunListState,
} from './run-list.domain';

const noRunState: Omit<RoutineRunState, 'phase' | 'background'> = {
  runId: '',
  source: { type: 'routine', id: '' },
  name: '',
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
  openTaskIds: [],
  completedInnerRuns: [],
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

export function listRunStates({ context }: RunListSnapshot): ListedRunState[] {
  return context.runs.map(({ snapshot }) => ({
    runId: snapshot.context.runId,
    state: { ...toRunState(snapshot), background: context.background },
  }));
}

export function toRunListState({ context }: RunListSnapshot): RunListState {
  const waiting = toWaitingRuns(context.runs).filter(run => toRunPhase(run.snapshot) === 'paused');
  const waitingRuns = waiting.map(({ snapshot }) => {
    const { runId, source, name } = snapshot.context;
    return { runId, source, name };
  });
  return { waitingRuns, message: context.message };
}

export function listGoingRuns({ context }: RunListSnapshot): GoingRun[] {
  return context.runs.filter(isGoing).map(({ snapshot }) => ({
    runId: snapshot.context.runId,
    sourceId: snapshot.context.source.id,
    phase: toRunPhase(snapshot),
  }));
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
