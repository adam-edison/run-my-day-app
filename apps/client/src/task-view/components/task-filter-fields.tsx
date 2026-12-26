import type { TaskListItem } from '@run-my-day/core/task-screen';
import {
  manualSortProperty,
  type TaskViewProperty,
  type TaskViewSort,
} from '@run-my-day/core/task-view';
import { taskViewFieldSet } from '@run-my-day/core/task-view-builder';

import type { FilterFields, SortFields } from '../../list-query/list-query.domain';
import {
  FILTER_OPTION_LABELS,
  FILTER_PROPERTY_LABELS,
  FILTER_PROPERTY_ORDER,
  SORT_PROPERTY_LABELS,
  SORT_PROPERTY_ORDER,
} from '../task-view.messages';
import { FilterTaskValue } from './FilterTaskValue.component';

export function toTaskSortFields(isManualOffered: boolean): SortFields<TaskViewSort['property']> {
  return {
    labels: SORT_PROPERTY_LABELS,
    order: isManualOffered ? [manualSortProperty, ...SORT_PROPERTY_ORDER] : SORT_PROPERTY_ORDER,
    soleProperty: manualSortProperty,
    noSortText: 'Sorted by date created.',
  };
}

export function toTaskFilterFields(tasks: TaskListItem[]): FilterFields<TaskViewProperty> {
  return {
    fieldSet: taskViewFieldSet,
    labels: FILTER_PROPERTY_LABELS,
    order: FILTER_PROPERTY_ORDER,
    minuteFields: ['estimate'],
    optionLabels: FILTER_OPTION_LABELS,
    renderIds: props => <FilterTaskValue {...props} tasks={tasks} />,
  };
}
