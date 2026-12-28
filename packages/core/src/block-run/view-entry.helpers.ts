import type { RunStep } from '../routine-run/routine-run.domain';
import { isTaskPlaying, isTaskRunnable, toOpenRunSteps } from '../routine-run/run-task.helpers';
import { toTaskViewTasks } from '../task-view/task-view-tasks.helpers';
import type { Task } from '../task/task.domain';
import type {
  BlockLists,
  BlockMoment,
  BlockPlan,
  BlockProgress,
  EntryRun,
  PlannedView,
  SkippedLoop,
} from './block-plan.domain';

const SECONDS_PER_MINUTE = 60;

export function toBlockMoment({ entries }: BlockPlan, lists: BlockLists): BlockMoment {
  const views = entries.flatMap(entry => ('routine' in entry ? [] : [entry]));
  const viewTasks = views.map(view => [view.viewKey, listViewTasks(view, lists)] as const);
  return { ...lists, viewTasks: new Map(viewTasks) };
}

export function isViewLimitReached({ limit }: PlannedView, entryRun: EntryRun): boolean {
  if (limit === null || entryRun.stepCount === 0) {
    return false;
  }

  const [nextStep] = entryRun.steps;

  if (limit.unit === 'tasks') {
    return nextStep === undefined && entryRun.taskIds.length >= limit.count;
  }

  if (limit.unit === 'steps') {
    return entryRun.stepCount >= limit.count;
  }

  const leftSeconds = limit.count * SECONDS_PER_MINUTE - entryRun.playedSeconds;
  const neededSeconds = nextStep === undefined ? 0 : toSecondsNeeded(nextStep);
  return leftSeconds <= 0 || neededSeconds > leftSeconds;
}

export function toSecondsNeeded({
  estimateSeconds,
  elapsedSeconds = 0,
}: Pick<RunStep, 'estimateSeconds' | 'elapsedSeconds'>): number {
  return Math.max(0, estimateSeconds - elapsedSeconds);
}

export function toNextTaskSteps(
  { viewKey }: PlannedView,
  progress: BlockProgress,
  { viewTasks }: BlockMoment
): RunStep[] {
  const { completedTaskIds, outTaskIds, stoppedTasks } = progress;
  const passedOver = new Set([...completedTaskIds, ...outTaskIds]);
  const matching = viewTasks.get(viewKey) ?? [];
  const tasks = matching.filter(task => !passedOver.has(task.id));
  const stopped = stoppedTasks.find(task => task.viewKey === viewKey);
  const continued = tasks.filter(task => task.id === stopped?.taskId);
  const later = tasks.filter(task => task.id !== stopped?.taskId);

  for (const task of [...continued, ...later]) {
    const steps = toTaskSteps(task, progress);

    if (steps.length > 0) {
      return steps;
    }
  }

  return [];
}

function listViewTasks(view: PlannedView, lists: BlockLists): Task[] {
  const { tasks, history, now, routineTaskIds } = lists;
  const matching = toTaskViewTasks(view.query, tasks, { history, now, routineTaskIds });
  return matching.filter(task =>
    task.repeat === null ? isTaskRunnable(task) : isTaskPlaying(task, history, now)
  );
}

function toTaskSteps(
  task: Task,
  { stoppedTasks, playCount, skippedLoops }: BlockProgress
): RunStep[] {
  const stopped = stoppedTasks.find(({ taskId }) => taskId === task.id);
  const entryKey = stopped?.entryKey ?? `${playCount}:${task.id}`;
  const steps = toOpenRunSteps({ task, entryKey, routines: [] });
  return withoutSkippedLoops(steps, skippedLoops);
}

function withoutSkippedLoops(steps: RunStep[], skippedLoops: SkippedLoop[]): RunStep[] {
  const skippedStepIds = skippedLoops.map(({ stepId }) => stepId);
  const skippedIds = new Set(skippedStepIds);
  const stepIds = steps.map(({ stepId }) => stepId);
  return steps.filter(({ stepId }, index) => {
    if (!skippedIds.has(stepId)) {
      return true;
    }

    const earlierIds = stepIds.slice(0, index);
    const earlierCount = earlierIds.filter(id => id === stepId).length;
    const skippedCount = skippedStepIds.filter(id => id === stepId).length;
    return earlierCount >= skippedCount;
  });
}
