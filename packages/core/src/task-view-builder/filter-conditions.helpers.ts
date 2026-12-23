import type { ListFieldSet } from '../list-query/list-query.domain';
import { taskViewProperties } from '../task-view/task-view-properties.helpers';
import type { TaskViewProperty } from '../task-view/task-view.domain';

export const taskViewFieldSet: ListFieldSet<TaskViewProperty> = {
  fields: taskViewProperties,
  firstProperty: 'title',
};
