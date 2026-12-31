import { listMatchingTasks } from '../routine/routine-views.helpers';
import { toTaskRunSteps } from '../routine-run/run-plan-steps.helpers';
import type { RunStep } from '../routine-run/run-step.domain';
import { isTaskPlaying } from '../routine-run/run-task.helpers';
import { toLimitSeconds } from '../task-view/task-view-limit.helpers';
import type { Task } from '../task/task.domain';
import type {
  BlockLists,
  BlockMoment,
  BlockPlan,
  BlockProgress,
  EntryRun,
  PlannedEntry,
  PlannedView,
  SkippedLoop,
} from './block-plan.domain';
import { toEntryRoutines } from './routine-entry.helpers';

export function toBlockMoment({ entries }: BlockPlan, lists: BlockLists): BlockMoment {
  const views = entries.flatMap(entry => ('routine' in entry ? [] : [entry]));
  const viewTasks = views.map(view => [view.viewKey, listViewTasks(view, lists)] as const);
  return { ...lists, viewTasks: new Map(viewTasks) };
}

export function isViewLimitReached({ limit }: PlannedView, entryRun: EntryRun): boolean {
  if (limit === null) {
    return false;
  }

  const { steps, stepCount, taskIds, playedSeconds } = entryRun;
  return limit.unit === 'tasks'
    ? stepCount > 0 && steps.length === 0 && taskIds.length >= limit.count
    : toLimitSeconds(limit) <= playedSeconds;
}

export function withViewTime(
  step: RunStep,
  entry: PlannedEntry,
  { entryRun }: Pick<BlockProgress, 'entryRun'>
): RunStep {
  const limit = 'routine' in entry ? null : entry.limit;

  if (limit?.unit !== 'minutes' || step.runsInBackground === true) {
    return step;
  }

  const playedSeconds = entryRun?.playedSeconds ?? 0;
  return { ...step, viewSecondsLeft: toLimitSeconds(limit) - playedSeconds };
}

export function toNextTaskSteps(
  entry: PlannedView,
  progress: BlockProgress,
  { viewTasks, tasks: currentTasks }: BlockMoment
): RunStep[] {
  const { viewKey, name } = entry;
  const { completedTaskIds, outTaskIds, stoppedTasks } = progress;
  const passedOver = new Set([...completedTaskIds, ...outTaskIds]);
  const matchingIds = (viewTasks.get(viewKey) ?? []).map(task => task.id);
  const taskEntries = currentTasks.map(task => [task.id, task] as const);
  const tasksById = new Map(taskEntries);
  const openIds = matchingIds.filter(id => !passedOver.has(id));
  const tasks = openIds.flatMap(id => tasksById.get(id) ?? []);
  const stopped = stoppedTasks.find(task => task.viewKey === viewKey);
  const continued = tasks.filter(task => task.id === stopped?.taskId);
  const later = tasks.filter(task => task.id !== stopped?.taskId);
  const routines = toEntryRoutines(entry, progress);

  for (const task of [...continued, ...later]) {
    const steps = toTaskSteps(task, progress);

    if (steps.length > 0) {
      return steps.map(step => ({ ...step, routines, viewName: name }));
    }
  }

  return [];
}

export function withoutSkippedLoops(steps: RunStep[], skippedLoops: SkippedLoop[]): RunStep[] {
  const countsLeft = new Map<string, number>();

  for (const { stepId } of skippedLoops) {
    countsLeft.set(stepId, (countsLeft.get(stepId) ?? 0) + 1);
  }

  return steps.filter(({ stepId }) => {
    const countLeft = countsLeft.get(stepId) ?? 0;
    countsLeft.set(stepId, countLeft - 1);
    return countLeft <= 0;
  });
}

function listViewTasks({ viewKey, query }: PlannedView, lists: BlockLists): Task[] {
  const { filter, sorts, manualOrder = [] } = query;
  const matching = listMatchingTasks({ id: viewKey, filter, sorts, manualOrder }, lists);
  return matching.filter(task => isTaskPlaying(task, lists.history, lists.now));
}

function toTaskSteps(
  task: Task,
  { stoppedTasks, playCount, skippedLoops }: BlockProgress
): RunStep[] {
  const stopped = stoppedTasks.find(({ taskId }) => taskId === task.id);
  const entryKey = stopped?.entryKey ?? `${playCount}:${task.id}`;
  const steps = toTaskRunSteps({ task, entryKey, routines: [] });
  return withoutSkippedLoops(steps, skippedLoops);
}
