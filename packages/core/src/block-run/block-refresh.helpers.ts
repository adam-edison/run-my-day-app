import { toTaskRunSteps } from '../routine-run/run-plan-steps.helpers';
import { isTaskPlaying, toCompletedTask } from '../routine-run/run-task.helpers';
import type { RunStep } from '../routine-run/run-step.domain';
import type { BlockLists, BlockPlay } from './block-plan.domain';
import { withoutSkippedLoops } from './view-entry.helpers';

export function toRefreshedPlay({ plan, progress }: BlockPlay, lists: BlockLists): BlockPlay {
  const { entryRun, skippedLoops } = progress;

  if (entryRun === null) {
    return { plan, progress };
  }

  const steps = toCurrentSteps(entryRun.steps, lists);
  const openSteps = withoutSkippedLoops(steps, skippedLoops);
  return { plan, progress: { ...progress, entryRun: { ...entryRun, steps: openSteps } } };
}

function toCurrentSteps(steps: RunStep[], lists: BlockLists): RunStep[] {
  const { history, now } = lists;
  const taskEntries = lists.tasks.map(task => [task.id, task] as const);
  const tasksById = new Map(taskEntries);
  const firstSteps = steps.filter(({ entryKey }, index) => steps[index - 1]?.entryKey !== entryKey);
  return firstSteps.flatMap(({ entryKey, routines, viewName, taskId, completionCount }) => {
    const task = tasksById.get(taskId);

    if (task?.completionCount !== completionCount || !isTaskPlaying(task, history, now)) {
      return [];
    }

    const completed = toCompletedTask(task, history, now);
    tasksById.set(taskId, completed);
    const openSteps = toTaskRunSteps({ task, entryKey, routines });
    return openSteps.map(step => ({ ...step, viewName }));
  });
}
