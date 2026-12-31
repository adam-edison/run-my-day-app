import type { TaskView } from '../../../src/task-view/task-view.domain';

export function toTestView(name: string): TaskView {
  return {
    id: crypto.randomUUID(),
    createdAt: '2026-12-27T08:00:00.000Z',
    name,
    filter: { type: 'group', match: 'all', conditions: [] },
    sorts: [],
    manualOrder: [],
    limit: null,
  };
}
