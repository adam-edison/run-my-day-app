import type { RunStep } from '../routine-run/run-step.domain';
import { toCompletedTask, toInterruptedTask } from '../routine-run/run-task.helpers';
import { markStepDone } from '../task/task-progress.helpers';
import type { RoutineLists, TaskLists } from './block-plan.domain';

export function toListsAfterLoop({ tasks }: TaskLists, step: RunStep): TaskLists {
  const { taskId, stepId, completionCount } = step;
  const loop = { stepId, timeSpentSeconds: null };
  return {
    tasks: tasks.map(task =>
      task.id === taskId && task.completionCount === completionCount
        ? { ...task, steps: markStepDone(task.steps, task.groups, loop) }
        : task
    ),
  };
}

export function toListsAfterTask({ tasks, history, now }: RoutineLists, taskId: string): TaskLists {
  return {
    tasks: tasks.map(task => (task.id === taskId ? toCompletedTask(task, history, now) : task)),
  };
}

export function toListsAfterStop(
  { tasks }: TaskLists,
  { taskId, stepId, completionCount, elapsedSeconds = 0 }: RunStep,
  playedSeconds: number
): TaskLists {
  const request = {
    id: taskId,
    stepId,
    elapsedSeconds: elapsedSeconds + playedSeconds,
    completionCount,
  };
  return {
    tasks: tasks.map(task => (task.id === taskId ? toInterruptedTask(task, request) : task)),
  };
}
