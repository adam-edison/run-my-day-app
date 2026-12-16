import type { DayAndTimeVersion } from '@run-my-day/core/day-and-time';
import type { TaskListItem } from '@run-my-day/core/task-screen';
import {
  createTaskViewPickerMachine,
  toFoundChoices,
  toPickedTasks,
  toTaskViewChoices,
} from '@run-my-day/core/task-view-picker';
import { useMachine } from '@xstate/react';
import { useCallback, useState } from 'react';

import { useAppClients } from '../../app.context';
import { useRefreshOnReturn } from '../../navigation/hooks/use-refresh-on-return.hook';
import { allTasksName, type TaskViewListProps } from '../task-view.domain';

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

  const { taskViews, routineTaskIds, chosenViewId, search, find } = snapshot.context;
  const chosenView = taskViews.find(view => view.id === chosenViewId) ?? null;
  const input = {
    tasks: chosenView === null ? shownTasks : allTasks,
    view: chosenView,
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

  return {
    chosenView,
    chosenName: chosenView?.name ?? allTasksName,
    isNarrowed: chosenView !== null || search.trim() !== '',
    search,
    pickedTasks: toPickedTasks(input),
    viewListProps,
    searchTasks(text: string): void {
      send({ type: 'searched', search: text });
    },
  };
}
