import type {
  InnerRun,
  InnerRunContents,
  RoutineRunContext,
  RunIdsInterface,
  RunRoutine,
  RunStep,
} from './routine-run.domain';
import type { InnerRunRecord, RunEndRecord, StepRunRecord } from './run-record.domain';

export function withInnerRunIds(steps: RunStep[], ids: RunIdsInterface): RunStep[] {
  const runIds = new Map<string, string>();
  return steps.map(step => ({
    ...step,
    routines: step.routines.map((routine, depth) => {
      const path = toPath(step.routines, depth);
      const runId = runIds.get(path) ?? ids.createId();
      runIds.set(path, runId);
      return { ...routine, runId };
    }),
  }));
}

export function toInnerRunIds(step: RunStep): Pick<StepRunRecord, 'innerRunIds'> {
  const innerRunIds = toInnerRuns(step).map(({ runId }) => runId);
  return innerRunIds.length === 0 ? {} : { innerRunIds };
}

export function toFollowedInnerRuns(context: RoutineRunContext): InnerRunContents {
  const step = context.steps[context.currentIndex];
  const innerRuns = step === undefined ? [] : toInnerRuns(step);
  const startedAt = toMoment(context);
  const ended = withoutRuns(context.innerRuns, innerRuns);
  const started = withoutRuns(innerRuns, context.innerRuns).map(run => ({
    type: 'started' as const,
    record: { ...run, startedAt },
  }));
  const ends = toEndRecords(ended, startedAt, 'complete');
  return { innerRuns, innerRunRecords: [...context.innerRunRecords, ...ends, ...started] };
}

export function toStoppedInnerRuns(context: RoutineRunContext): InnerRunContents {
  const endedAt = toMoment(context);
  const ends = toEndRecords(context.innerRuns, endedAt, 'incomplete');
  return { innerRuns: [], innerRunRecords: [...context.innerRunRecords, ...ends] };
}

function toInnerRuns({ routines }: RunStep): InnerRun[] {
  return routines.flatMap(({ name, routineId, runId }) =>
    routineId === undefined || runId === undefined ? [] : [{ runId, routineId, routineName: name }]
  );
}

function withoutRuns(runs: InnerRun[], others: InnerRun[]): InnerRun[] {
  return runs.filter(({ runId }) => others.every(other => other.runId !== runId));
}

function toEndRecords(
  runs: InnerRun[],
  endedAt: string,
  outcome: RunEndRecord['outcome']
): InnerRunRecord[] {
  return [...runs].reverse().map(run => ({
    type: 'ended',
    record: { ...run, endedAt, outcome, stepRuns: [], pauseChanges: [], extensions: [] },
  }));
}

function toPath(routines: RunRoutine[], depth: number): string {
  const keys = routines.slice(0, depth + 1).map(({ key }) => key);
  return keys.join('/');
}

function toMoment({ currentStartedAt }: RoutineRunContext): string {
  return new Date(currentStartedAt).toISOString();
}
