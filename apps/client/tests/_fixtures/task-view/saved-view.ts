import type { TaskView, TaskViewCondition } from '@run-my-day/core/task-view';

const everyTask: TaskView['filter'] = { type: 'group', match: 'all', conditions: [] };

export function toSavedView(id: string, name: string, fields: Partial<TaskView> = {}): TaskView {
  return {
    id,
    createdAt: '2026-12-01T15:00:00.000Z',
    name,
    filter: everyTask,
    sorts: [{ property: 'title', direction: 'ascending' }],
    manualOrder: [],
    limit: null,
    ...fields,
  };
}

export function toConditionFilter(condition: Omit<TaskViewCondition, 'type'>): TaskView['filter'] {
  return { type: 'group', match: 'all', conditions: [{ type: 'condition', ...condition }] };
}
