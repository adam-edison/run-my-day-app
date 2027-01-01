import type { ListSingleValue } from '../list-query/list-query.domain';
import type { TaskViewMoment, TaskViewProperty } from './task-view.domain';

export type StoredTaskViewProperty = Exclude<TaskViewProperty, 'id' | 'routine' | 'skippedAt'>;

export type TaskViewPropertyValues = Record<StoredTaskViewProperty, ListSingleValue>;

export type TaskViewValuesMoment = Omit<TaskViewMoment, 'routineTaskIds' | 'skippedTasks'>;

export interface TaskViewValues {
  searchText: string;
  staleAfter: string | null;
  filterValues: TaskViewPropertyValues;
  sortValues: TaskViewPropertyValues;
}
