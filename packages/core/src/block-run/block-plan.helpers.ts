import type { Block } from '../block/block.domain';
import type { Routine } from '../routine/routine.domain';
import type { TaskView } from '../task-view/task-view.domain';
import type { BlockPlan, PlannedEntry } from './block-plan.domain';

const allTasksKey = 'all-tasks';

export function toBlockPlan(
  { isRepeating, entries }: Pick<Block, 'isRepeating' | 'entries'>,
  { routines, taskViews }: { routines: Routine[]; taskViews: TaskView[] }
): BlockPlan {
  const planned = entries.flatMap((entry): PlannedEntry[] => {
    if ('routineId' in entry) {
      const found = routines.filter(({ id }) => id === entry.routineId);
      return found.map(routine => ({ id: entry.id, routine }));
    }

    const { id, taskViewId, limit } = entry;

    if (taskViewId === null) {
      const filter = { type: 'group' as const, match: 'all' as const, conditions: [] };
      return [{ id, viewKey: allTasksKey, query: { filter, sorts: [] }, limit }];
    }

    const found = taskViews.filter(view => view.id === taskViewId);
    return found.map(({ filter, sorts, manualOrder }) => ({
      id,
      viewKey: taskViewId,
      query: { filter, sorts, manualOrder },
      limit,
    }));
  });
  return { isRepeating, entries: planned };
}

export function toRoutineTaskIds(routines: Routine[]): Set<string> {
  const taskIds = routines.flatMap(({ entries }) =>
    entries.flatMap(entry => ('task' in entry ? [entry.task.id] : []))
  );
  return new Set(taskIds);
}
