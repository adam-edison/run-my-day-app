import { toDayAndTimeHistory, toUserDate } from '@run-my-day/core/day-and-time';
import {
  createTaskScreenMachine,
  emptyTaskListPage,
  type TaskListQuery,
  toTaskListItems,
  toTaskScreenState,
} from '@run-my-day/core/task-screen';
import { isManualSort, toLimitParts, toManuallyOrderedTasks } from '@run-my-day/core/task-view';
import { useMachine } from '@xstate/react';
import { useCallback, useEffect, useMemo, useState } from 'react';

import { useAppClients } from '../../app.context';
import { useMinuteRender } from '../../clock/hooks/use-minute-render.hook';
import { useRefreshOnCapture } from '../../navigation/hooks/use-refresh-on-capture.hook';
import { useRefreshOnReturn } from '../../navigation/hooks/use-refresh-on-return.hook';

export function useTaskScreen(viewQuery: Omit<TaskListQuery, 'areDoneAndCanceledShown'>) {
  const [areDoneAndCanceledShown, setDoneAndCanceledShown] = useState(false);
  const { taskListApi, deviceTimeZone, clock } = useAppClients();
  useMinuteRender(clock);
  const [machine] = useState(() => createTaskScreenMachine(taskListApi));
  const [snapshot, send] = useMachine(machine);
  const queryText = JSON.stringify({ ...viewQuery, areDoneAndCanceledShown });
  const query = useMemo<TaskListQuery>(() => JSON.parse(queryText), [queryText]);
  useEffect(() => send({ type: 'queried', query }), [send, query]);
  const refreshTasks = useCallback(() => send({ type: 'refreshed' }), [send]);
  useRefreshOnReturn(refreshTasks);
  useRefreshOnCapture(refreshTasks);

  const state = toTaskScreenState(snapshot);
  const { page } = state;
  const { tasks, dayAndTimeHistory, withinCount, limitUse } = page ?? emptyTaskListPage;
  const timeZone = deviceTimeZone.readTimeZone();
  const now = clock.now().toISOString();
  const history = toDayAndTimeHistory(dayAndTimeHistory, timeZone);
  const today = toUserDate(history, now);
  const isDayOver = page !== null && page.today !== today;
  useEffect(() => {
    if (isDayOver) {
      refreshTasks();
    }
  }, [isDayOver, today, refreshTasks]);

  const items = toTaskListItems({
    tasks,
    dayAndTimeHistory,
    deviceTimeZone: timeZone,
    now,
  });
  const { view } = viewQuery;
  const isManual = view !== null && isManualSort(view.sorts);
  const listed = isManual ? toManuallyOrderedTasks(items, view.manualOrder ?? []) : items;
  const limit = limitUse?.limit ?? null;
  const moment = { history, now, today };

  return {
    state,
    query,
    parts: toLimitParts({ tasks: listed, limit, withinCount, moment }),
    limitUse,
    areDoneAndCanceledShown,
    refreshTasks,
    revealRow: useCallback(
      (revealedQuery: TaskListQuery, index: number) =>
        send({ type: 'rowRevealed', query: revealedQuery, index }),
      [send]
    ),
    loadMoreTasks: useCallback(() => send({ type: 'moreRequested' }), [send]),
    showDoneAndCanceled: setDoneAndCanceledShown,
  };
}
