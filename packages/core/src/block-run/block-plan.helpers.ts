import type { Block } from '../block/block.domain';
import type { Routine } from '../routine/routine.domain';
import { toRoutineSettings } from '../routine/routine-settings.helpers';
import type { RoutineMembers } from '../routine/routine-views.domain';
import type { RunRoutine } from '../routine-run/run-step.domain';
import type { TaskView } from '../task-view/task-view.domain';
import type { BlockPlan, PlannedEntry, PlannedView, PlanPlace } from './block-plan.domain';

export function toBlockPlan(
  { isRepeating, entries }: Pick<Block, 'isRepeating' | 'entries'>,
  { routines, taskViews }: { routines: Routine[]; taskViews: TaskView[] }
): BlockPlan {
  const planned = entries.flatMap((entry): PlannedEntry[] => {
    const { id } = entry;

    if ('routineId' in entry) {
      const found = routines.filter(routine => routine.id === entry.routineId);
      return found.flatMap(routine => {
        const outer = { ...toRunRoutine(routine, id), isInBlock: true };
        return listRoutineEntries(routine, { id, routines: [outer] });
      });
    }

    const found = taskViews.filter(view => view.id === entry.taskViewId);
    return found.map(view => toPlannedView(view, { id, routines: [] }));
  });
  return { isRepeating, entries: planned };
}

export function toRoutinePlan(routine: Routine): BlockPlan {
  const entries = listRoutineEntries(routine, { id: routine.id, routines: [] });
  return { isRepeating: false, entries };
}

export function hasView({ entries }: Routine): boolean {
  return entries.some(entry => 'view' in entry || ('routine' in entry && hasView(entry.routine)));
}

export function listRoutineMembers(routines: Routine[]): RoutineMembers {
  const entries = routines.flatMap(routine => routine.entries);
  return {
    taskIds: entries.flatMap(entry => ('task' in entry ? [entry.task.id] : [])),
    views: entries.flatMap(entry => ('view' in entry ? [entry.view] : [])),
  };
}

function listRoutineEntries(routine: Routine, { id, routines }: PlanPlace): PlannedEntry[] {
  if (routine.isArchived) {
    return [];
  }

  if (!hasView(routine)) {
    return [{ id, routine, routines }];
  }

  return routine.entries.flatMap((entry): PlannedEntry[] => {
    const entryId = `${id}/${entry.id}`;

    if ('view' in entry) {
      return [toPlannedView(entry.view, { id: entryId, routines })];
    }

    if ('task' in entry) {
      return [{ id: entryId, routine: { ...routine, entries: [entry] }, routines }];
    }

    const inner = toRunRoutine(entry.routine, entryId);
    return listRoutineEntries(entry.routine, { id: entryId, routines: [...routines, inner] });
  });
}

function toPlannedView(view: TaskView, { id, routines }: PlanPlace): PlannedView {
  const { id: viewKey, name, filter, sorts, manualOrder, limit } = view;
  return { id, viewKey, name, query: { filter, sorts, manualOrder }, limit, routines };
}

function toRunRoutine(routine: Routine, key: string): RunRoutine {
  const { id: routineId, name } = routine;
  return { key, name, routineId, ...toRoutineSettings(routine) };
}
