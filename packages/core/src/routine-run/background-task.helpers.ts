import type {
  BackgroundStep,
  BackgroundStepEnd,
  BackgroundTask,
  SettledBackground,
  TaskOrigin,
} from './background-task.domain';
import type { RoutineRunContext, RoutineRunState, RunStep } from './routine-run.domain';
import { toRealSeconds } from './run-time.helpers';

const MILLISECONDS_PER_SECOND = 1000;

export function toLeavingTasks(context: RoutineRunContext): BackgroundTask[] {
  const { steps, currentIndex, skippedIndexes, runId, routineId, routineName, timeZone } = context;
  const step = steps[currentIndex];

  if (step === undefined) {
    return [];
  }

  const { entryKey, returned } = step;
  const skipped = steps.filter(
    (other, index) => other.entryKey === entryKey && skippedIndexes.includes(index)
  );
  return [
    {
      id: `${runId}:${entryKey}`,
      hostRunId: runId,
      origin: returned?.origin ?? { runId, routineId, routineName, position: currentIndex },
      timeZone,
      steps: steps.filter((other, index) => index >= currentIndex && other.entryKey === entryKey),
      currentIndex: 0,
      startedAt: context.currentStartedAt,
      extendedMilliseconds: 0,
      extensions: [],
      endedAt: null,
      skippedStepIds: [...(returned?.skippedStepIds ?? []), ...skipped.map(({ stepId }) => stepId)],
    },
  ];
}

export function toContentsWithoutTask(context: RoutineRunContext) {
  const { steps, currentIndex, awayTaskIds, runId } = context;
  const [leaving] = toLeavingTasks(context);
  const entryKey = steps[currentIndex]?.entryKey;
  const isAwaited = leaving?.origin.runId === runId;
  return {
    steps: steps.filter((step, index) => index <= currentIndex || step.entryKey !== entryKey),
    currentIndex: currentIndex + 1,
    awayTaskIds: isAwaited ? [...awayTaskIds, leaving.id] : awayTaskIds,
  };
}

export function toBackgroundEndsAt(task: BackgroundTask): number {
  const estimateSeconds = task.steps[task.currentIndex]?.estimateSeconds ?? 0;
  return task.startedAt + estimateSeconds * MILLISECONDS_PER_SECOND + task.extendedMilliseconds;
}

export function toSettledBackground(tasks: BackgroundTask[], now: number): SettledBackground {
  const settled = tasks.map(task => toSettledTask(task, now));
  return {
    tasks: settled.flatMap(({ task }) => (task.steps.length === task.currentIndex ? [] : [task])),
    ends: settled.flatMap(({ task, ends }) => ends.map(end => ({ origin: task.origin, end }))),
  };
}

export function toReadyTasks(tasks: BackgroundTask[]): BackgroundTask[] {
  const ready = tasks.filter(task => task.endedAt !== null);
  return ready.sort(
    (one, other) =>
      (one.endedAt ?? 0) - (other.endedAt ?? 0) || one.origin.position - other.origin.position
  );
}

export function toReturnedSteps(task: BackgroundTask): RunStep[] {
  const { id, origin, skippedStepIds } = task;
  const left = task.steps.slice(task.currentIndex);
  return left.map(step => ({
    ...step,
    entryKey: id,
    routines: [],
    returned: { origin, skippedStepIds },
  }));
}

export function toExtendedTasks(
  tasks: BackgroundTask[],
  { id, addedSeconds }: { id: string; addedSeconds: number },
  now: number
): BackgroundTask[] {
  return tasks.map(task => {
    const step = task.steps[task.currentIndex];

    if (task.id !== id || task.endedAt !== null || step === undefined) {
      return task;
    }

    const { taskId, stepId } = step;
    const occurredAt = new Date(now).toISOString();
    return {
      ...task,
      extendedMilliseconds: task.extendedMilliseconds + addedSeconds * MILLISECONDS_PER_SECOND,
      extensions: [...task.extensions, { taskId, stepId, occurredAt, addedSeconds }],
    };
  });
}

export function toAdoptedTasks(tasks: BackgroundTask[], origin: TaskOrigin, runId: string) {
  return tasks.map(task =>
    task.origin.runId === origin.runId ? { ...task, origin: { ...task.origin, runId } } : task
  );
}

export function toBackgroundSteps({
  background,
}: Pick<RoutineRunState, 'background'>): BackgroundStep[] {
  const counting = background.filter(task => task.endedAt === null);
  const steps = counting.flatMap(task => {
    const { id, startedAt, currentIndex } = task;
    return task.steps.slice(currentIndex, currentIndex + 1).map(step => ({
      id,
      stepTitle: step.stepTitle,
      estimateSeconds: step.estimateSeconds,
      startedAt,
      endsAt: toBackgroundEndsAt(task),
      nextSteps: task.steps.slice(currentIndex + 1, currentIndex + 2),
    }));
  });
  return steps.sort((one, other) => one.endsAt - other.endsAt);
}

export function listNextSteps(
  state: Pick<RoutineRunState, 'steps' | 'currentIndex' | 'background'>
): RunStep[] {
  const next = state.steps.slice(state.currentIndex + 1, state.currentIndex + 2);
  const [firstBack] = toBackgroundSteps(state);
  return next.length > 0 || firstBack === undefined ? next : firstBack.nextSteps;
}

function toSettledTask(
  task: BackgroundTask,
  now: number
): { task: BackgroundTask; ends: BackgroundStepEnd[] } {
  const ends: BackgroundStepEnd[] = [];
  let settled = task;

  while (isTimeUp(settled, now)) {
    ends.push(...toStepEnds(settled));
    settled = toTaskAfterStep(settled);
  }

  return { task: settled, ends };
}

function isTimeUp(task: BackgroundTask, now: number): boolean {
  return task.endedAt === null && toBackgroundEndsAt(task) <= now;
}

function toTaskAfterStep(task: BackgroundTask): BackgroundTask {
  const endsAt = toBackgroundEndsAt(task);
  const currentIndex = task.currentIndex + 1;
  const isNextInBackground = task.steps[currentIndex]?.runsInBackground === true;
  return {
    ...task,
    currentIndex,
    startedAt: endsAt,
    extendedMilliseconds: 0,
    extensions: [],
    endedAt: isNextInBackground ? null : endsAt,
  };
}

function toStepEnds(task: BackgroundTask): BackgroundStepEnd[] {
  const { steps, currentIndex, startedAt, extensions, skippedStepIds } = task;
  const left = steps.slice(currentIndex + 1);
  const unfinishedIds = [...left.map(({ stepId }) => stepId), ...skippedStepIds];
  return steps.slice(currentIndex, currentIndex + 1).map(step => {
    const { taskId, stepId, stepTitle, estimateSeconds } = step;
    const realSeconds = toRealSeconds(toBackgroundEndsAt(task) - startedAt);
    const run = {
      completionCount: step.completionCount,
      roundCount: step.group?.roundCount ?? 1,
      loopCount: step.loopCount,
      isLastOfStep: !unfinishedIds.includes(stepId),
      isLastOfTask: unfinishedIds.length === 0,
    };
    return {
      stepRun: {
        taskId,
        stepId,
        startedAt: new Date(startedAt).toISOString(),
        estimateSeconds,
        realSeconds,
        outcome: 'done',
      },
      extensions,
      save: { request: { id: taskId, stepId, timeSpentSeconds: realSeconds, run }, stepTitle },
    };
  });
}
