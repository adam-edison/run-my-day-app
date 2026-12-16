import type { DayAndTimeVersion } from '@run-my-day/core/day-and-time';
import type { TaskListItem } from '@run-my-day/core/task-screen';
import { toConditionCount } from '@run-my-day/core/task-view-builder';
import {
  createTaskViewPickerMachine,
  toDraftQuery,
  toFoundChoices,
  toPickedTasks,
  toShownQuery,
  toTaskViewChoices,
} from '@run-my-day/core/task-view-picker';
import { useMachine } from '@xstate/react';
import { useCallback, useState } from 'react';

import { useAppClients } from '../../app.context';
import { useRefreshOnReturn } from '../../navigation/hooks/use-refresh-on-return.hook';
import { allTasksName, type FilterBuilderProps, type TaskViewListProps } from '../task-view.domain';

export function useTaskViewPicker(
  allTasks: TaskListItem[],
  shownTasks: TaskListItem[],
  dayAndTimeHistory: DayAndTimeVersion[]
) {
  const { taskViewApi, deviceTimeZone, clock } = useAppClients();
  const [machine] = useState(() => createTaskViewPickerMachine(taskViewApi));
  const [snapshot, send] = useMachine(machine);
  const refresh = useCallback(() => send({ type: 'refreshed' }), [send]);
  useRefreshOnReturn(refresh);

  const { context } = snapshot;
  const { taskViews, routineTaskIds, chosenViewId, search, find } = context;
  const chosenView = taskViews.find(view => view.id === chosenViewId) ?? null;
  const { isQueried, query } = toShownQuery(context);
  const input = {
    tasks: isQueried ? allTasks : shownTasks,
    view: isQueried ? query : null,
    search,
    routineTaskIds,
    dayAndTimeHistory,
    deviceTimeZone: deviceTimeZone.readTimeZone(),
    now: clock.now().toISOString(),
  };
  const choices = toTaskViewChoices(taskViews, { ...input, tasks: allTasks });

  const viewListProps: TaskViewListProps = {
    phase: snapshot.value,
    allTasksCount: shownTasks.length,
    choices: toFoundChoices(choices, find),
    chosenViewId: chosenView?.id ?? null,
    find,
    onFind: text => send({ type: 'viewsFound', find: text }),
    onChoose: id => send({ type: 'viewChosen', id }),
    onRetry: refresh,
  };

  const pickedTasks = toPickedTasks(input);
  const { filter } = toDraftQuery(context);
  const filterBuilderProps: FilterBuilderProps = {
    filter,
    tasks: allTasks,
    matchCount: pickedTasks.length,
    taskCount: input.tasks.length,
    onEdit: edit => send({ type: 'filterEdited', edit }),
  };

  return {
    isQueried,
    conditionCount: toConditionCount(query.filter),
    chosenName: chosenView?.name ?? allTasksName,
    isNarrowed: isQueried || search.trim() !== '',
    search,
    pickedTasks,
    viewListProps,
    filterBuilderProps,
    searchTasks(text: string): void {
      send({ type: 'searched', search: text });
    },
  };
}
