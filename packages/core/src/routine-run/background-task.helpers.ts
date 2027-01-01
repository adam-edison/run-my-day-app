import type { BackgroundTask } from './background-task.domain';
import { listSkippedBlockLoops } from './run-block.helpers';
import type { TaskOrigin } from './run-step.domain';
import type { RoutineRunContext } from './routine-run.domain';
import type { RunStep } from './run-step.domain';

const MILLISECONDS_PER_SECOND = 1000;

export function toLeavingTasks(context: RoutineRunContext): BackgroundTask[] {
  const { steps, currentIndex, skippedIndexes, runId, timeZone } = context;
  const step = steps[currentIndex];

  if (step === undefined) {
    return [];
  }

  const { entryKey, returned, taskId } = step;
  const skippedHere = steps.filter(
    (other, index) => other.entryKey === entryKey && skippedIndexes.includes(index)
  );
  const skippedEarlier = listSkippedBlockLoops(context).filter(loop => loop.taskId === taskId);
  const skipped = [...(returned?.skippedStepIds ?? []), ...toStepIds(skippedHere)];
  const skippedStepIds = [...new Set([...skipped, ...toStepIds(skippedEarlier)])];
  return [
    {
      id: `${runId}:${entryKey}`,
      hostRunId: runId,
      origin: returned?.origin ?? toOrigin(context, step),
      timeZone,
      steps: steps.filter((other, index) => index >= currentIndex && other.entryKey === entryKey),
      currentIndex: 0,
      startedAt: context.currentStartedAt,
      extendedMilliseconds: 0,
      extensions: [],
      endedAt: null,
      ends: [],
      skippedStepIds,
    },
  ];
}

export function toContentsWithoutTask(context: RoutineRunContext) {
  const { steps, currentIndex, awayTaskIds, runId } = context;
  const [leaving] = toLeavingTasks(context);

  if (leaving === undefined) {
    return {};
  }

  const isAwaited = leaving.origin.runId === runId;
  return {
    ...toStepsWithoutTask(steps, currentIndex),
    awayTaskIds: isAwaited ? [...awayTaskIds, leaving.id] : awayTaskIds,
  };
}

export function toStepsWithoutTask(steps: RunStep[], leavingIndex: number) {
  const entryKey = steps[leavingIndex]?.entryKey;
  const left = steps.slice(leavingIndex);
  const leaving = left.filter(step => step.entryKey === entryKey);
  const kept = [...steps.slice(0, leavingIndex), ...listFirstBackgroundSteps(leaving)];
  const others = left.filter(step => step.entryKey !== entryKey);
  return { steps: [...kept, ...others], currentIndex: kept.length };
}

export function toEndedTasks(tasks: BackgroundTask[]): BackgroundTask[] {
  const ended = tasks.filter(task => task.endedAt !== null);
  return ended.sort(
    (one, other) =>
      (one.endedAt ?? 0) - (other.endedAt ?? 0) || one.origin.position - other.origin.position
  );
}

export function toReadyTasks(tasks: BackgroundTask[]): BackgroundTask[] {
  return toEndedTasks(tasks).filter(task => !isTaskFinished(task));
}

export function isTaskFinished({ steps, currentIndex }: BackgroundTask): boolean {
  return currentIndex >= steps.length;
}

export function listFirstBackgroundSteps(steps: RunStep[]): RunStep[] {
  const firstOther = steps.findIndex(step => step.runsInBackground !== true);
  return firstOther === -1 ? steps : steps.slice(0, firstOther);
}

export function toSentPlace(
  task: Pick<BackgroundTask, 'steps'>,
  { steps, currentIndex }: Pick<RoutineRunContext, 'steps' | 'currentIndex'>
) {
  const playedKeys = steps.slice(0, currentIndex).map(step => step.entryKey);
  const lastIndex = playedKeys.lastIndexOf(task.steps[0]?.entryKey ?? '');
  const stepCount = listFirstBackgroundSteps(task.steps).length;
  return { firstIndex: lastIndex - stepCount + 1, lastIndex };
}

export function toReturnedSteps(task: BackgroundTask): RunStep[] {
  const { id, origin, skippedStepIds } = task;
  const left = task.steps.slice(task.currentIndex);
  return left.map((step, index) => ({
    ...step,
    entryKey: id,
    routines: [],
    isResumed: index === 0,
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

function toStepIds(steps: Pick<RunStep, 'stepId'>[]): string[] {
  return steps.map(({ stepId }) => stepId);
}

function toOrigin(context: RoutineRunContext, { taskId, taskTitle }: RunStep): TaskOrigin {
  const { runId, source, name, currentIndex: position } = context;
  return source.type === 'block'
    ? { runId, source: { type: 'task', id: taskId }, name: taskTitle, position }
    : { runId, source, name, position };
}
