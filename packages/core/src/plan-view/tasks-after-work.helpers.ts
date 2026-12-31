import { toCompletedTask } from '../routine-run/run-task.helpers';
import { isEveryStepDone, markStepDone } from '../task/task-progress.helpers';
import type { Task } from '../task/task.domain';
import type { PlannedStep, WorkedTime } from './plan-view.domain';

const millisecondsPerSecond = 1000;

export function toTasksAfterWork(
  tasks: Task[],
  steps: PlannedStep[],
  { history, startsAt }: WorkedTime
): Task[] {
  const taskIds = steps.map(({ step }) => step.taskId);
  const workedIds = new Set(taskIds);
  const worked = tasks.filter(({ id }) => workedIds.has(id));
  const taskEntries = worked.map(task => [task.id, task] as const);
  const tasksById = new Map(taskEntries);
  let endsAt = startsAt;

  for (const planned of steps) {
    const task = tasksById.get(planned.step.taskId);
    endsAt += planned.plannedSeconds * millisecondsPerSecond;

    if (task !== undefined) {
      const changed = toWorkedTask(task, planned);
      const now = new Date(endsAt).toISOString();
      const after = isEveryStepDone(changed.steps) ? toCompletedTask(task, history, now) : changed;
      tasksById.set(task.id, after);
    }
  }

  return tasks.map(task => tasksById.get(task.id) ?? task);
}

function toWorkedTask(task: Task, { step, plannedSeconds, isFinished }: PlannedStep): Task {
  const { stepId, elapsedSeconds = 0 } = step;

  if (isFinished) {
    const loop = { stepId, timeSpentSeconds: null };
    return { ...task, steps: markStepDone(task.steps, task.groups, loop) };
  }

  const interrupted = {
    status: 'interrupted' as const,
    elapsedSeconds: elapsedSeconds + plannedSeconds,
  };
  const steps = task.steps.map(saved =>
    saved.id === stepId ? { ...saved, ...interrupted } : saved
  );
  return { ...task, steps };
}
