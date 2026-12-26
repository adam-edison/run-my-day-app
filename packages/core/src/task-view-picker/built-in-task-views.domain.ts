import type { TaskView } from '../task-view/task-view.domain';

export type BuiltInTaskView = Pick<TaskView, 'id' | 'name' | 'filter' | 'sorts'>;

export const inboxTaskView: BuiltInTaskView = {
  id: 'inbox',
  name: 'Inbox',
  filter: {
    type: 'group',
    match: 'all',
    conditions: [{ type: 'condition', property: 'status', operator: 'is', value: 'inbox' }],
  },
  sorts: [],
};

export const archivedTaskView: BuiltInTaskView = {
  id: 'archived',
  name: 'Archived',
  filter: {
    type: 'group',
    match: 'all',
    conditions: [{ type: 'condition', property: 'status', operator: 'is', value: 'archived' }],
  },
  sorts: [],
};

export const builtInTaskViews: BuiltInTaskView[] = [inboxTaskView, archivedTaskView];
