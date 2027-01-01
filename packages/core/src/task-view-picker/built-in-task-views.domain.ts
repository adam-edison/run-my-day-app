import type { TaskView } from '../task-view/task-view.domain';

export type BuiltInTaskView = Pick<TaskView, 'id' | 'name' | 'filter' | 'sorts'>;

export const recentlyAddedTaskView: BuiltInTaskView = {
  id: 'recentlyAdded',
  name: 'Recently Added',
  filter: {
    type: 'group',
    match: 'all',
    conditions: [
      {
        type: 'condition',
        property: 'createdAt',
        operator: 'isAfter',
        value: { daysFromToday: -7 },
      },
    ],
  },
  sorts: [{ property: 'createdAt', direction: 'descending' }],
};

export const skippedTaskView: BuiltInTaskView = {
  id: 'skipped',
  name: 'Skipped',
  filter: {
    type: 'group',
    match: 'all',
    conditions: [{ type: 'condition', property: 'skippedAt', operator: 'isNotEmpty' }],
  },
  sorts: [{ property: 'skippedAt', direction: 'descending' }],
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

export const builtInTaskViews: BuiltInTaskView[] = [
  recentlyAddedTaskView,
  skippedTaskView,
  archivedTaskView,
];
