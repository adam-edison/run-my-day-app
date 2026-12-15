import { openTaskApi } from '../task/task-api';

interface RoutineBody {
  name: string;
  entries: { task: { title: string } }[];
}

export function openRoutineApi(userId: string) {
  return openTaskApi(userId).set('X-CSRF-Token', 'orpc');
}

export function toEntryTitles(routine: RoutineBody): string[] {
  return routine.entries.map(entry => entry.task.title);
}

export function toRoutineTaskTitles(routines: RoutineBody[]) {
  return routines.map(routine => ({ name: routine.name, tasks: toEntryTitles(routine) }));
}
