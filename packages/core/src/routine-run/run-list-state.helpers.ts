import type { RoutineRunPhase, RoutineRunState } from './routine-run.domain';
import type { StepRunEvent } from '../activity-log/run-event.domain';
import type { RunningDevice } from '../running-device/running-device.domain';
import { toRunFields } from './routine-run-steps.helpers';
import { toRunPhase, toRunState } from './routine-run-state.helpers';
import type {
  GoingRun,
  ListedRun,
  ListedRunState,
  RunElsewhere,
  RunListSnapshot,
  RunListState,
} from './run-list.domain';
import { toStepRunEvent } from './run-events.helpers';
import { isRunWaiting, toRunsInPauseOrder } from './saved-run.helpers';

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

export function toRoutineRunState(snapshot: RunListSnapshot): RoutineRunState {
  const { context } = snapshot;
  const { background } = context;
  const [shown] = listShownRun(context.runs);
  const isSettled = snapshot.matches({ open: 'settled' });
  const isStartMoving = !isSettled && context.request?.type === 'runRequested';

  if (shown === undefined || isStartMoving) {
    return { ...noRunState, background, phase: isSettled ? 'idle' : 'loading' };
  }

  const notes = context.runs.flatMap(run => run.snapshot.context.notes);
  return { ...toRunState(shown.snapshot), background, notes };
}

export function listRunStates({ context }: RunListSnapshot): ListedRunState[] {
  return context.runs.map(({ snapshot }) => ({
    runId: snapshot.context.runId,
    isRestored: snapshot.context.isRestored,
    state: { ...toRunState(snapshot), background: context.background },
  }));
}

export function toRunListState(snapshot: RunListSnapshot): RunListState {
  const { context } = snapshot;
  const waiting = toWaitingRuns(context.runs).filter(run => toRunPhase(run.snapshot) === 'paused');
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

export function listGoingStepRuns({ context }: RunListSnapshot): (StepRunEvent & { id: string })[] {
  const going = context.runs.filter(isGoing).map(({ snapshot }) => snapshot.context);
  const runs = [...going, ...(context.elsewhere?.runs ?? [])];
  return runs.flatMap(run => {
    const fields = toRunFields(run);
    return run.stepRuns.map((stepRun, index) => ({
      id: `${run.runId} ${index}`,
      ...toStepRunEvent(fields, stepRun),
    }));
  });
}

function toRunsElsewhere(elsewhere: RunningDevice | null): RunElsewhere[] {
  const newestFirst = toRunsInPauseOrder(elsewhere?.runs ?? []).reverse();
  const listed = newestFirst.filter((run, index) => index === 0 || !isRunWaiting(run));
  return listed.map(({ runId, name, pausedAt }) => ({
    runId,
    name,
    isPaused: pausedAt !== null,
  }));
}
