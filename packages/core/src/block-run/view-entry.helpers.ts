import type { RunStep } from '../routine-run/run-step.domain';
import { toSecondsNeeded } from '../routine-run/run-time.helpers';
import { toTaskRunSteps } from '../routine-run/run-plan-steps.helpers';
import { isTaskPlaying, isTaskRunnable } from '../routine-run/run-task.helpers';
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

export function toNextTaskSteps(
  { viewKey, name }: PlannedView,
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
      return steps.map(step => ({ ...step, viewName: name }));
    }
  }

  return [];
}

export function isTaskOfView(
  task: Task,
  { history, now }: Pick<BlockLists, 'history' | 'now'>
): boolean {
  return task.repeat === null ? isTaskRunnable(task) : isTaskPlaying(task, history, now);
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

function listViewTasks(view: PlannedView, lists: BlockLists): Task[] {
  const matching = toTaskViewTasks(view.query, lists.tasks, lists);
  return matching.filter(task => isTaskOfView(task, lists));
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
