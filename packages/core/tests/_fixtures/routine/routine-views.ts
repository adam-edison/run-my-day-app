import { randomUUID } from 'node:crypto';

import type { Routine, SavedRoutine } from '../../../src/routine/routine';
import { toRoutineViews } from '../../../src/routine/routine-views.helpers';
import type { Task } from '../../../src/task/task';
import type {
  TaskView,
  TaskViewCondition,
  TaskViewContext,
} from '../../../src/task-view/task-view.domain';

export const cleaningTagId = '0b1f7a52-6d1c-4a5e-9c3b-2f8e4d6a7b10';

export function toView(name: string, fields: Partial<TaskView> = {}): TaskView {
  return {
    id: randomUUID(),
    createdAt: '2026-12-01T15:00:00.000Z',
    name,
    filter: { type: 'group', match: 'all', conditions: [] },
    sorts: [{ property: 'title', direction: 'ascending' }],
    manualOrder: [],
    limit: null,
    ...fields,
  };
}

export function toFilter(...conditions: Omit<TaskViewCondition, 'type'>[]): TaskView['filter'] {
  return {
    type: 'group',
    match: 'all',
    conditions: conditions.map(condition => ({ type: 'condition', ...condition })),
  };
}

export function listViewTitles(
  views: TaskView[],
  {
    tasks,
    routines,
    context,
  }: { tasks: Task[]; routines: SavedRoutine[]; context: TaskViewContext }
): string[][] {
  const { history, now, labels } = context;
  const source = { tasks, routines, views, history, now, labels };
  return toRoutineViews(views, source).map(view => view.tasks.map(task => task.title));
}

export function toSavedRoutine(name: string, contents: (Task | TaskView)[]): SavedRoutine {
  const entries = contents.map(content =>
    'title' in content
      ? { id: randomUUID(), taskId: content.id }
      : { id: randomUUID(), taskViewId: content.id }
  );
  const createdAt = '2026-12-01T15:00:00.000Z';
  return { id: randomUUID(), createdAt, name, isArchived: false, lastRunAt: null, entries };
}

export function toRoutineWithViews(
  name: string,
  contents: (Task | TaskView | Routine)[],
  { tasks, context }: { tasks: Task[]; context: TaskViewContext }
): Routine {
  const entries = contents.map(content => {
    const id = randomUUID();

    if ('title' in content) {
      return { id, task: content };
    }

    if ('entries' in content) {
      return { id, routine: content };
    }

    const { history, now, labels } = context;
    const source = { tasks, history, now, labels, routines: [], views: [] };
    const [view] = toRoutineViews([content], source);
    return { id, view: view! };
  });
  const createdAt = '2026-12-01T15:00:00.000Z';
  return { id: randomUUID(), createdAt, name, isArchived: false, lastRunAt: null, entries };
}
