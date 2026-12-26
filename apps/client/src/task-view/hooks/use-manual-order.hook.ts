import type { TaskListItem } from '@run-my-day/core/task-screen';
import { manualSortProperty, type TaskMove } from '@run-my-day/core/task-view';
import {
  hasMovableTasks,
  isChosenViewSaved,
  type TaskViewPickerEvent,
  type TaskViewPickerSnapshot,
  toDraftQuery,
  toJoinRequests,
  toPickedTasks,
} from '@run-my-day/core/task-view-picker';
import { useEffect } from 'react';

import type { PageListMove } from '../../navigation/page-list-drag.domain';
import { toTaskSortFields } from '../components/task-filter-fields';
import type {
  ManualOrderInput,
  OrderQuestionProps,
  TaskMoveHandler,
  TaskQuerySheetsProps,
} from '../task-view.domain';

export function useManualOrder(
  { context }: TaskViewPickerSnapshot,
  send: (event: TaskViewPickerEvent) => void,
  { picked, allTasks }: ManualOrderInput
) {
  useEffect(() => {
    const requests = toJoinRequests(context.taskViews, { ...picked, tasks: allTasks });
    requests.forEach(request => send({ type: 'tasksJoined', request }));
  });

  const isManualOffered = isChosenViewSaved(context);
  const sortListProps: TaskQuerySheetsProps['sortListProps'] = {
    sorts: toDraftQuery(context).sorts,
    fields: toTaskSortFields(isManualOffered),
    onEdit(edit) {
      if (edit.type === 'sortChanged' && edit.sort.property === manualSortProperty) {
        const shownTasks = toPickedTasks({ ...picked, search: '' });
        send({ type: 'manualChosen', shownTasks });
        return;
      }

      send({ type: 'sortsEdited', edit });
    },
  };

  const orderQuestionProps: OrderQuestionProps = {
    isOpen: context.orderQuestion !== null,
    onUseLastOrder: () => send({ type: 'lastOrderUsed' }),
    onUseScreenOrder: () => send({ type: 'screenOrderUsed' }),
    onCancel: () => send({ type: 'manualCanceled' }),
  };

  const moveTask: TaskMoveHandler | null = hasMovableTasks(context)
    ? listMove => {
        const move = toTaskMove(listMove);
        send({ type: 'taskMoved', move });
      }
    : null;

  return { sortListProps, orderQuestionProps, moveTask };
}

function toTaskMove({ items, item, toIndex }: PageListMove<TaskListItem>): TaskMove {
  const shownTaskIds = items.map(task => task.id);
  return { shownTaskIds, taskId: item.id, toIndex };
}
