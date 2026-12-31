import { toTaskRunSteps } from '../routine-run/run-plan-steps.helpers';
import { isTaskPlaying, toCompletedTask } from '../routine-run/run-task.helpers';
import type { RunStep } from '../routine-run/run-step.domain';
import type { Task } from '../task/task.domain';
import type { BlockLists, BlockPlay, PlannedEntry } from './block-plan.domain';
import { isTaskOfView, withoutSkippedLoops } from './view-entry.helpers';

export function toRefreshedPlay({ plan, progress }: BlockPlay, lists: BlockLists): BlockPlay {
  const { entryRun, position, skippedLoops } = progress;
  const entry = plan.entries[position];

  if (entryRun === null || entry === undefined) {
    return { plan, progress };
  }

  const steps = toCurrentSteps(entry, entryRun.steps, lists);
  const openSteps = withoutSkippedLoops(steps, skippedLoops);
  return { plan, progress: { ...progress, entryRun: { ...entryRun, steps: openSteps } } };
}

function toCurrentSteps(entry: PlannedEntry, steps: RunStep[], lists: BlockLists): RunStep[] {
  const { history, now } = lists;
  const taskEntries = lists.tasks.map(task => [task.id, task] as const);
  const tasksById = new Map(taskEntries);
  const firstSteps = steps.filter(({ entryKey }, index) => steps[index - 1]?.entryKey !== entryKey);
  return firstSteps.flatMap(({ entryKey, routines, viewName, taskId, completionCount }) => {
    const task = tasksById.get(taskId);

    if (task?.completionCount !== completionCount || !isPlayingIn(entry, task, lists)) {
      return [];
    }

    const completed = toCompletedTask(task, history, now);
    tasksById.set(taskId, completed);
    const openSteps = toTaskRunSteps({ task, entryKey, routines });
    return openSteps.map(step => ({ ...step, viewName }));
  });
}

function isPlayingIn(entry: PlannedEntry, task: Task, lists: BlockLists): boolean {
  return 'routine' in entry
    ? isTaskPlaying(task, lists.history, lists.now)
    : isTaskOfView(task, lists);
}
