import type { TaskListItem, TaskListQuery } from '@run-my-day/core/task-screen';
import {
  isManualSort,
  manualSortProperty,
  type TaskMove,
  type TaskViewSort,
} from '@run-my-day/core/task-view';
import {
  hasMovableTasks,
  isChosenViewSaved,
  toDraftQuery,
} from '@run-my-day/core/task-view-picker';
import { useEffect } from 'react';

import { useAppClients } from '../../app.context';
import type { SortListProps } from '../../list-query/list-query.domain';
import type { PageListMove } from '../../navigation/page-list-drag.domain';
import { toTaskSortFields } from '../components/task-filter-fields';
import type {
  LoadedTaskList,
  OrderQuestionProps,
  TaskMoveHandler,
  TaskViewActor,
} from '../task-view.domain';

export function useManualOrder(
  { snapshot, send, actorRef }: TaskViewActor,
  { page, query }: LoadedTaskList
) {
  const { taskListApi } = useAppClients();
  const { context } = snapshot;
  const { taskViews, chosenViewId } = context;

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const manualViews = taskViews.filter(view => isManualSort(view.sorts));

    if (page !== null && manualViews.length > 0) {
      void taskListApi
        .listJoinRequests(manualViews, signal)
        .then(requests => {
          const currentRequests = signal.aborted ? [] : requests;
          currentRequests.forEach(request => send({ type: 'tasksJoined', request }));
        })
        .catch(() => undefined);
    }

    return () => controller.abort();
  }, [taskListApi, page, taskViews, send]);

  const isManualOffered = isChosenViewSaved(context);
  const sortListProps: SortListProps<TaskViewSort['property']> = {
    sorts: toDraftQuery(context).sorts,
    fields: toTaskSortFields(isManualOffered),
    onEdit(edit) {
      if (edit.type === 'sortChanged' && edit.sort.property === manualSortProperty) {
        const { signal } = new AbortController();
        const wholeQuery = toWholeQuery(query);
        void taskListApi
          .listPlacedTasks(wholeQuery, signal)
          .then(shownTasks => {
            if (actorRef.getSnapshot().context.chosenViewId === chosenViewId) {
              send({ type: 'manualChosen', shownTasks });
            }
          })
          .catch(() => undefined);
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

function toWholeQuery(query: TaskListQuery): TaskListQuery {
  const view = query.view === null ? null : { ...query.view, limit: null };
  return { ...query, view, search: '' };
}

function toTaskMove({ items, item, toIndex }: PageListMove<TaskListItem>): TaskMove {
  const shownTaskIds = items.map(task => task.id);
  return { shownTaskIds, taskId: item.id, toIndex };
}
