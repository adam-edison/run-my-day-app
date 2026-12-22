import type { ListFilterEdit, ListSortEdit } from '../list-query/list-query.domain';
import type { TaskViewProperty, TaskViewSort } from '../task-view/task-view.domain';

export type TaskViewFilterEdit = ListFilterEdit<TaskViewProperty>;

export type TaskViewSortEdit = ListSortEdit<TaskViewSort['property']>;
