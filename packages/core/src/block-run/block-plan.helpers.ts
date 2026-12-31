import type { Block } from '../block/block.domain';
import type { Routine } from '../routine/routine.domain';
import type { TaskView } from '../task-view/task-view.domain';
import type { BlockPlan, PlannedEntry } from './block-plan.domain';

export function toBlockPlan(
  { isRepeating, entries }: Pick<Block, 'isRepeating' | 'entries'>,
  { routines, taskViews }: { routines: Routine[]; taskViews: TaskView[] }
): BlockPlan {
  const planned = entries.flatMap((entry): PlannedEntry[] => {
    if ('routineId' in entry) {
      const found = routines.filter(({ id }) => id === entry.routineId);
      return found.map(routine => ({ id: entry.id, routine }));
    }

    const { id, taskViewId } = entry;
    const found = taskViews.filter(view => view.id === taskViewId);
    return found.map(({ name, filter, sorts, manualOrder }) => ({
      id,
      viewKey: taskViewId,
      name,
      query: { filter, sorts, manualOrder },
      limit: null,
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
