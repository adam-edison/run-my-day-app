import type { TaskView } from '../task-view/task-view.domain';

export type BuiltInTaskView = Pick<TaskView, 'id' | 'name' | 'filter' | 'sorts'>;

const recentDayCount = 7;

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
        operator: 'isOnOrAfter',
        value: { daysFromToday: 1 - recentDayCount },
      },
    ],
  },
  sorts: [{ property: 'createdAt', direction: 'descending' }],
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

export const builtInTaskViews: BuiltInTaskView[] = [recentlyAddedTaskView, archivedTaskView];
