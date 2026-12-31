import type { InnerRun, InnerRunContents, RunIdsInterface } from './inner-run.domain';
import type { RoutineRunContext, RoutineRunPieceInput } from './routine-run.domain';
import type { RunRoutine, RunStep } from './run-step.domain';
import type { InnerRunRecord, RunEndRecord } from './run-record.domain';

export const innerRunContents = {
  innerRunsFollowed: ({ context }: RoutineRunPieceInput) => toFollowedInnerRuns(context),
  innerRunsStopped: ({ context }: RoutineRunPieceInput) => toStoppedInnerRuns(context),
  innerRunRecorded: ({ context }: RoutineRunPieceInput) => ({
    innerRunRecords: context.innerRunRecords.slice(1),
  }),
};

export function withInnerRunIds(
  steps: RunStep[],
  ids: RunIdsInterface,
  earlierSteps: RunStep[] = []
): RunStep[] {
  const earlierRunIds = earlierSteps.flatMap(listRunIds);
  const runIds = new Map(earlierRunIds);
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

export function toFollowedInnerRuns(
  context: RoutineRunContext,
  now: number = context.currentStartedAt
): InnerRunContents {
  const { steps, currentIndex, awayTaskIds, stoppedTaskIds } = context;
  const { innerRuns, innerRunRecords, completedInnerRuns, isStepStarted } = context;
  const current = isStepStarted ? steps.slice(currentIndex, currentIndex + 1) : [];
  const currentRoutines = current.flatMap(step => listRoutines(context, step));
  const left = steps.slice(currentIndex).flatMap(step => listRoutines(context, step));
  const away = awayTaskIds.flatMap(id => listRoutinesOfTask(context, id));
  const stopped = stoppedTaskIds.flatMap(id => listRoutinesOfTask(context, id));
  const playing = toInnerRuns(context, currentRoutines);
  const startedAt = toMoment(now);
  const ended = withoutRuns(innerRuns, [...left, ...away]);
  const completed = withoutRuns(ended, stopped);
  const openRuns = innerRuns.map(({ run }) => run);
  const started = withoutRuns(playing, openRuns);
  const starts = started.map(({ run }) => ({
    type: 'started' as const,
    record: { ...run, startedAt },
  }));
  const endedInnerFirst = [...ended].reverse();
  const newlyCompleted = endedInnerFirst.filter(innerRun => completed.includes(innerRun));
  const ends = endedInnerFirst.map(innerRun => {
    const outcome = completed.includes(innerRun) ? 'complete' : 'incomplete';
    return toEndRecord(context, innerRun, { outcome, endedAt: startedAt });
  });
  return {
    innerRuns: [...innerRuns.filter(innerRun => !ended.includes(innerRun)), ...started],
    innerRunRecords: [...innerRunRecords, ...ends, ...starts],
    completedInnerRuns: [
      ...completedInnerRuns,
      ...newlyCompleted.map(({ run }) => ({ runId: run.runId, completedAt: now })),
    ],
  };
}

export function toRecordedItems(
  { stepRuns, pauseChanges, extensions }: RoutineRunContext,
  runId: string | undefined
) {
  return {
    stepRuns: stepRuns
      .filter(({ routineRunId }) => routineRunId === runId)
      .map(({ routineRunId: _id, ...stepRun }) => stepRun),
    pauseChanges: pauseChanges
      .filter(({ routineRunId }) => routineRunId === runId)
      .map(({ routineRunId: _id, ...change }) => change),
    extensions: extensions
      .filter(({ routineRunId }) => routineRunId === runId)
      .map(({ routineRunId: _id, ...extension }) => extension),
  };
}

export function toRoutineOwner({ routines }: RunStep): { routineRunId?: string } {
  const owner = routines.find(({ isInBlock }) => isInBlock === true);
  return owner?.runId === undefined ? {} : { routineRunId: owner.runId };
}

export function listRoutines(
  context: Pick<RoutineRunContext, 'runId' | 'steps'>,
  step: RunStep
): RunRoutine[] {
  if (step.returned === undefined) {
    return step.routines;
  }

  const isOwn = step.returned.origin.runId === context.runId;
  return isOwn ? listRoutinesOfTask(context, step.entryKey) : [];
}

export function listRoutinesOfTask(
  { steps }: Pick<RoutineRunContext, 'steps'>,
  taskKey: string
): RunRoutine[] {
  const first = steps.find(
    ({ returned, entryKey }) => returned === undefined && taskKey.endsWith(`:${entryKey}`)
  );
  return first?.routines ?? [];
}

function toStoppedInnerRuns(context: RoutineRunContext): InnerRunContents {
  const endedAt = toMoment(context.currentStartedAt);
  const ends = [...context.innerRuns]
    .reverse()
    .map(innerRun => toEndRecord(context, innerRun, { outcome: 'incomplete', endedAt }));
  const { innerRunRecords, completedInnerRuns } = context;
  return { innerRuns: [], innerRunRecords: [...innerRunRecords, ...ends], completedInnerRuns };
}

function toInnerRuns(
  { runId: outerRunId, stepRuns }: RoutineRunContext,
  routines: RunRoutine[]
): InnerRun[] {
  const earlierStepRunCount = stepRuns.length;
  return routines.flatMap(({ name, routineId, runId, isInBlock = false }) =>
    routineId === undefined || runId === undefined
      ? []
      : [
          {
            run: { runId, outerRunId, routineId, routineName: name },
            earlierStepRunCount,
            isInBlock,
          },
        ]
  );
}

function withoutRuns(innerRuns: InnerRun[], others: Pick<RunRoutine, 'runId'>[]): InnerRun[] {
  return innerRuns.filter(({ run }) => others.every(({ runId }) => runId !== run.runId));
}

function toEndRecord(
  context: RoutineRunContext,
  { run, earlierStepRunCount, isInBlock }: InnerRun,
  end: Pick<RunEndRecord, 'outcome' | 'endedAt'>
): InnerRunRecord {
  const ownSteps = context.steps.filter(step =>
    listRoutines(context, step).some(({ runId }) => runId === run.runId)
  );
  const stepIds = ownSteps.map(({ stepId }) => stepId);
  const stepRuns = context.stepRuns.slice(earlierStepRunCount);
  const done = stepRuns.filter(
    ({ outcome, stepId }) => outcome === 'done' && stepIds.includes(stepId)
  );
  const items = toRecordedItems(context, run.runId);
  const { source, name } = context;
  const inBlock = isInBlock === true ? { block: { id: source.id, name } } : {};
  const record = { ...run, ...end, ...inBlock, doneStepCount: done.length, ...items };
  return { type: 'ended', record };
}

function listRunIds({ routines }: RunStep): [string, string][] {
  return routines.flatMap(({ runId }, depth): [string, string][] =>
    runId === undefined ? [] : [[toPath(routines, depth), runId]]
  );
}

function toPath(routines: RunRoutine[], depth: number): string {
  const keys = routines.slice(0, depth + 1).map(({ key }) => key);
  return keys.join('/');
}

function toMoment(now: number): string {
  return new Date(now).toISOString();
}
