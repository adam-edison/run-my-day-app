import type { Routine } from '../routine/routine.domain';
import type { Task } from '../task/task.domain';
import type { BlockScreenApis, BlockScreenLists } from './block-screen.domain';

export async function loadBlockLists(
  apis: BlockScreenApis,
  signal: AbortSignal
): Promise<BlockScreenLists> {
  const blocks = await apis.blockApi.listBlocks(signal);
  const lists = await loadListsBesideBlocks(apis, signal);
  return { ...lists, blocks };
}

export async function loadDayLists(
  apis: BlockScreenApis,
  signal: AbortSignal
): Promise<BlockScreenLists> {
  const lists = await loadListsBesideBlocks(apis, signal);
  const blocks = await apis.blockApi.listBlocks(signal).catch(() => []);
  return { ...lists, blocks };
}

export function withChangedTasks(lists: BlockScreenLists, changed: Task[]): BlockScreenLists {
  const pairs = changed.map(task => [task.id, task] as const);
  const changedById = new Map(pairs);
  return {
    ...lists,
    tasks: lists.tasks.map(task => changedById.get(task.id) ?? task),
    routines: lists.routines.map(routine => toRoutineWithTasks(routine, changedById)),
  };
}

function toRoutineWithTasks(routine: Routine, changedById: Map<string, Task>): Routine {
  const entries = routine.entries.map(entry => {
    if ('view' in entry) {
      return entry;
    }

    return 'task' in entry
      ? { ...entry, task: changedById.get(entry.task.id) ?? entry.task }
      : { ...entry, routine: toRoutineWithTasks(entry.routine, changedById) };
  });
  return { ...routine, entries };
}

async function loadListsBesideBlocks(
  apis: BlockScreenApis,
  signal: AbortSignal
): Promise<Omit<BlockScreenLists, 'blocks'>> {
  const [routines, tasks, taskViews, labels, skippedTasks, calendarRead, dayAndTimeHistory] =
    await Promise.all([
      apis.routineApi.listRoutines(signal),
      apis.taskApi.listTasks(signal),
      apis.taskViewApi.listTaskViews(signal),
      apis.labelApi.listLabels(signal),
      apis.taskListApi.listSkippedTasks(signal),
      apis.calendarApi.findEvents(signal),
      apis.dayAndTimeApi.listDayAndTimeHistory(signal),
    ] as const);
  return { routines, tasks, taskViews, labels, skippedTasks, calendarRead, dayAndTimeHistory };
}
