import type { TaskView } from '@run-my-day/core/task-view';

export function toTaskView(id: string, name: string): TaskView {
  return {
    id,
    createdAt: '2026-12-10T10:00:00.000Z',
    name,
    filter: { type: 'group', match: 'all', conditions: [] },
    sorts: [],
    manualOrder: [],
    limit: null,
  };
}

export function toManualTaskView(id: string, name: string, manualOrder: string[]): TaskView {
  const view = toTaskView(id, name);
  return { ...view, sorts: [{ property: 'manual', direction: 'ascending' }], manualOrder };
}
