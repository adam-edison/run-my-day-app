import type { RoutineRunPhase, RoutineRunState } from './routine-run.domain';
import type { StepRunEvent } from '../activity-log/run-event.domain';
import { toRunPhase, toRunState } from './routine-run-state.helpers';
import type {
  BlockMessage,
  GoingRun,
  ListedRun,
  ListedRunState,
  RunElsewhere,
  RunListContext,
  RunListSnapshot,
  RunListState,
} from './run-list.domain';
import { listStepRunEvents } from './run-record.helpers';
import type { SleepPhase } from './sleep-following.domain';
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
  viewEndsAt: Number.POSITIVE_INFINITY,
  pausedAt: null,
  pauseSeconds: null,
  isOvertime: false,
  timeZone: '',
  notes: [],
  openTaskIds: [],
  completedInnerRuns: [],
  blockEndsAt: null,
  bufferMinutes: 0,
  blockAnnouncements: null,
  isBlockRepeating: false,
  nextBlock: null,
};

const goingPhases = new Set<RoutineRunPhase>(['running', 'paused', 'waiting']);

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
    isContinued: snapshot.context.isContinued,
    backgroundEndTimes: snapshot.context.backgroundEndTimes,
    isEndedInPause: snapshot.context.isEndedInPause,
    state: { ...toRunState(snapshot), background: context.background },
  }));
}

export function listPausedRunStates({ context }: RunListSnapshot): RoutineRunState[] {
  const newestFirst = toWaitingRuns(context.runs).reverse();
  return newestFirst.map(({ snapshot }) => ({
    ...toRunState(snapshot),
    background: context.background,
  }));
}

export function toRunListState(snapshot: RunListSnapshot): RunListState {
  const { context } = snapshot;
  const waiting = toWaitingRuns(context.runs).filter(run => toRunPhase(run.snapshot) === 'paused');
  const waitingRuns = waiting.map(({ snapshot }) => {
    const { runId, source, name } = snapshot.context;
    return { runId, source, name };
  });
  const blockMessage = listCurrentMessages(context).at(-1) ?? null;
  const { phase } = toRoutineRunState(snapshot);
  const isStartLoading = phase === 'loading' && context.request?.type !== 'runHere';
  return {
    waitingRuns,
    runsElsewhere: isStartLoading ? [] : toRunsElsewhere(context),
    hasOtherRunningDevice: context.elsewhere !== null,
    message: context.message ?? blockMessage,
  };
}

export function listCurrentMessages({
  blockMessages,
  runs,
  eventMemory,
}: Pick<RunListContext, 'blockMessages' | 'runs' | 'eventMemory'>): BlockMessage[] {
  return blockMessages.filter(message =>
    message.type === 'overbooked'
      ? runs.some(run => run.actor.id === message.runId && isInFirstStep(run))
      : eventMemory.toldEventIds.includes(message.eventId)
  );
}

export function toSleepPhase({ context }: RunListSnapshot): SleepPhase {
  return context.sleep.phase;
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
  return goingPhases.has(phase);
}

export function isGoing({ snapshot }: ListedRun): boolean {
  const phase = toRunPhase(snapshot);
  return isGoingPhase(phase);
}

export function listGoingStepRuns({ context }: RunListSnapshot): (StepRunEvent & { id: string })[] {
  const going = context.runs.filter(isGoing).map(({ snapshot }) => snapshot.context);
  const runs = [...going, ...(context.elsewhere?.runs ?? [])];
  return runs.flatMap(run =>
    listStepRunEvents(run).map((event, index) => ({ id: `${run.runId} ${index}`, ...event }))
  );
}

function isInFirstStep(run: ListedRun): boolean {
  return isGoing(run) && run.snapshot.context.currentIndex === 0;
}

function toRunsElsewhere({
  elsewhere,
  blocksElsewhere,
}: Pick<RunListContext, 'elsewhere' | 'blocksElsewhere'>): RunElsewhere[] {
  const { waiting, endedRunIds } = blocksElsewhere;
  const going = (elsewhere?.runs ?? []).filter(({ runId }) => !endedRunIds.includes(runId));
  const newestFirst = toRunsInPauseOrder(going).reverse();
  const listed = newestFirst.filter((run, index) => index === 0 || !isRunWaiting(run));
  const runs = listed.map(({ runId, name, pausedAt }) => ({
    runId,
    name,
    isPaused: pausedAt !== null,
  }));
  return [...waiting, ...runs];
}
