import type { Routine } from '../../../src/routine/routine';
import type { Task } from '../../../src/task/task';

export function withSavedTasks(routine: Routine, tasks: Task[]): Routine {
  const entries = routine.entries.map(entry =>
    'task' in entry
      ? { ...entry, task: tasks.find(({ id }) => id === entry.task.id) ?? entry.task }
      : entry
  );
  return { ...routine, entries };
}
