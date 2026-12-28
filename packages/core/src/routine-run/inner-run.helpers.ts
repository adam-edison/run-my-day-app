import type { InnerRunContents, RoutineRunContext, RunIdsInterface } from './routine-run.domain';
import type { InnerRun, RunRoutine, RunStep } from './saved-run.domain';
import type { InnerRunRecord, RunEndRecord } from './run-record.domain';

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

export function toFollowedInnerRuns(context: RoutineRunContext): InnerRunContents {
  const { steps, currentIndex, innerRuns, innerRunRecords, stepRuns } = context;
  const current = toInnerRuns(steps[currentIndex], stepRuns.length);
  const startedAt = toMoment(context);
  const ended = withoutRuns(innerRuns, current);
  const started = withoutRuns(current, innerRuns);
  const starts = started.map(({ run }) => ({
    type: 'started' as const,
    record: { ...run, startedAt },
  }));
  const ends = toEndRecords(context, ended, 'complete');
  return {
    innerRuns: [...withoutRuns(innerRuns, ended), ...started],
    innerRunRecords: [...innerRunRecords, ...ends, ...starts],
  };
}

export function toStoppedInnerRuns(context: RoutineRunContext): InnerRunContents {
  const ends = toEndRecords(context, context.innerRuns, 'incomplete');
  return { innerRuns: [], innerRunRecords: [...context.innerRunRecords, ...ends] };
}

function toInnerRuns(step: RunStep | undefined, earlierStepRunCount: number): InnerRun[] {
  const routines = step?.routines ?? [];
  return routines.flatMap(({ name, routineId, runId }) =>
    routineId === undefined || runId === undefined
      ? []
      : [{ run: { runId, routineId, routineName: name }, earlierStepRunCount }]
  );
}

function withoutRuns(innerRuns: InnerRun[], others: InnerRun[]): InnerRun[] {
  return innerRuns.filter(({ run }) => others.every(other => other.run.runId !== run.runId));
}

function toEndRecords(
  context: RoutineRunContext,
  innerRuns: InnerRun[],
  outcome: RunEndRecord['outcome']
): InnerRunRecord[] {
  const endedAt = toMoment(context);
  return [...innerRuns].reverse().map(({ run, earlierStepRunCount }) => {
    const stepRuns = context.stepRuns.slice(earlierStepRunCount);
    const doneStepCount = stepRuns.filter(stepRun => stepRun.outcome === 'done').length;
    const end = { endedAt, outcome, doneStepCount };
    return {
      type: 'ended',
      record: { ...run, ...end, stepRuns: [], pauseChanges: [], extensions: [] },
    };
  });
}

function toPath(routines: RunRoutine[], depth: number): string {
  const keys = routines.slice(0, depth + 1).map(({ key }) => key);
  return keys.join('/');
}

function toMoment({ currentStartedAt }: RoutineRunContext): string {
  return new Date(currentStartedAt).toISOString();
}
