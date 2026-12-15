import type { DayAndTimeVersion } from '@run-my-day/core/day-and-time';
import type { TaskListItem } from '@run-my-day/core/task-screen';
import { toConditionCount } from '@run-my-day/core/task-view-builder';
import {
  createTaskViewPickerMachine,
  hasUnsavedEdits,
  toDraftQuery,
  toFoundChoices,
  toPickedTasks,
  toShownQuery,
  type ShownTaskViewQuery,
  type TaskViewPickerEvent,
  type TaskViewPickerSnapshot,
  toTaskViewChoices,
} from '@run-my-day/core/task-view-picker';
import { useMachine } from '@xstate/react';
import { useCallback, useState } from 'react';

import { useAppClients } from '../../app.context';
import { useRefreshOnReturn } from '../../navigation/hooks/use-refresh-on-return.hook';
import {
  allTasksName,
  type FilterBuilderProps,
  type SaveViewProps,
  type SortListProps,
  type TaskViewListProps,
} from '../task-view.domain';
import { SAVE_FAILED_MESSAGE } from '../task-view.messages';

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
  const shownQuery = toShownQuery(context);
  const { isQueried } = shownQuery;
  const input = {
    ...toQueriedTasks(shownQuery, allTasks, shownTasks),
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
  const { filter, sorts } = toDraftQuery(context);
  const filterBuilderProps: FilterBuilderProps = {
    filter,
    tasks: allTasks,
    matchCount: pickedTasks.length,
    taskCount: input.tasks.length,
    onEdit: edit => send({ type: 'filterEdited', edit }),
  };

  const sortListProps: SortListProps = {
    sorts,
    onEdit: edit => send({ type: 'sortsEdited', edit }),
  };
  const saveViewProps = toSaveViewProps(snapshot, send);

  return {
    isQueried,
    conditionCount: toConditionCount(shownQuery.query.filter),
    chosenName: chosenView?.name ?? allTasksName,
    isNarrowed: isQueried || search.trim() !== '',
    search,
    pickedTasks,
    viewListProps,
    filterBuilderProps,
    sortListProps,
    saveViewProps,
    searchTasks(text: string): void {
      send({ type: 'searched', search: text });
    },
  };
}

function toSaveViewProps(
  { context, value }: TaskViewPickerSnapshot,
  send: (event: TaskViewPickerEvent) => void
): SaveViewProps {
  const nameProblem = context.saveProblems.find(problem => problem.field === 'name');
  const filterProblem = context.saveProblems.find(problem => problem.field === 'filter');
  const failure = context.hasSaveFailed ? SAVE_FAILED_MESSAGE : null;
  return {
    isEdited: hasUnsavedEdits(context),
    isOpen: context.isSaveOpen,
    isSaving: value === 'saving',
    name: context.saveName,
    nameProblem: nameProblem?.message ?? null,
    problem: filterProblem?.message ?? failure,
    onOpen: () => send({ type: 'saveOpened' }),
    onClose: () => send({ type: 'saveClosed' }),
    onNameChange: name => send({ type: 'saveNameChanged', name }),
    onSave: () => send({ type: 'saveRequested' }),
  };
}

function toQueriedTasks(
  { isQueried, query }: ShownTaskViewQuery,
  allTasks: TaskListItem[],
  shownTasks: TaskListItem[]
) {
  return isQueried ? { tasks: allTasks, view: query } : { tasks: shownTasks, view: null };
}
