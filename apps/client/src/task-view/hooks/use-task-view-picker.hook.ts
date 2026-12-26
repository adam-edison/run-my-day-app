import type { DayAndTimeVersion } from '@run-my-day/core/day-and-time';
import { toDueCalendarSettings } from '@run-my-day/core/due-dialog';
import { emptyNewTaskDraft } from '@run-my-day/core/task';
import type { TaskListItem } from '@run-my-day/core/task-screen';
import {
  toUnarchivedTasks,
  type TaskViewProperty,
  type TaskViewSort,
} from '@run-my-day/core/task-view';
import { toConditionCount } from '@run-my-day/core/list-query';
import {
  builtInTaskViews,
  createTaskViewPickerMachine,
  isCreatingTaskView,
  isNewViewEdited,
  isTaskViewSavePending,
  isViewChangedSinceOpened,
  toDraftQuery,
  toFoundChoices,
  toKnownViews,
  toNewTaskValues,
  toPickedTasks,
  toShownQuery,
  type ShownTaskViewQuery,
  type TaskViewApiInterface,
  type TaskViewPickerActorRef,
  type TaskViewPickerEvent,
  type TaskViewPickerSnapshot,
  toPendingTaskViewSave,
  toTaskViewChoices,
  toTaskViewPickerPhase,
  toTaskViewSaveStatus,
} from '@run-my-day/core/task-view-picker';
import { useMachine } from '@xstate/react';
import { useCallback, useEffect, useState } from 'react';

import { useAppClients } from '../../app.context';
import type { FilterBuilderProps, SortListProps } from '../../list-query/list-query.domain';
import { useRefreshOnReturn } from '../../navigation/hooks/use-refresh-on-return.hook';
import { taskSortFields, toTaskFilterFields } from '../components/task-filter-fields';
import { useKeptTaskViewEdit } from './use-kept-task-view-edit.hook';
import { useTaskViewManage } from './use-task-view-manage.hook';
import {
  allTasksName,
  type SaveViewProps,
  type TaskViewListProps,
  type ViewAutosaveProps,
} from '../task-view.domain';
import {
  SAVE_FAILED_MESSAGE,
  VIEW_DELETED_ELSEWHERE_MESSAGE,
  toMatchCountText,
  VIEW_SAVE_STATUS_TEXTS,
} from '../task-view.messages';

export function useTaskViewPicker(
  allTasks: TaskListItem[],
  shownTasks: TaskListItem[],
  dayAndTimeHistory: DayAndTimeVersion[]
) {
  const { taskViewApi, deviceTimeZone, clock } = useAppClients();
  const [machine] = useState(() => createTaskViewPickerMachine(taskViewApi));
  const [snapshot, send, actorRef] = useMachine(machine);
  useSaveOnLeave(actorRef, taskViewApi);
  useKeptTaskViewEdit(snapshot, actorRef, toTaskViewPickerPhase(snapshot) === 'ready');
  const refresh = useCallback(() => send({ type: 'refreshed' }), [send]);
  useRefreshOnReturn(refresh);
  const manage = useTaskViewManage(snapshot, send);
  const { renameViewProps, deleteViewProps } = manage;

  const { context } = snapshot;
  const { taskViews, routineTaskIds, chosenViewId, search, find } = context;
  const chosenView = toKnownViews(taskViews).find(view => view.id === chosenViewId) ?? null;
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
  const builtInChoices = toTaskViewChoices(builtInTaskViews, { ...input, tasks: allTasks });

  const viewListProps: TaskViewListProps = {
    phase: toTaskViewPickerPhase(snapshot),
    allTasksCount: toUnarchivedTasks(shownTasks).length,
    builtInChoices,
    choices: toFoundChoices(choices, find),
    chosenViewId: chosenView?.id ?? null,
    focusReturnViewId: manage.focusReturnViewId,
    find,
    onFind: text => send({ type: 'viewsFound', find: text }),
    onChoose: id => send({ type: 'viewChosen', id }),
    onRename: manage.renameView,
    onDelete: manage.deleteView,
    onFocusReturned: manage.clearFocusReturn,
    onRetry: refresh,
  };

  const { today } = toDueCalendarSettings(input);
  const newTaskQuery = { filter: shownQuery.query.filter, defaults: emptyNewTaskDraft, today };
  const newTaskValues = chosenView === null ? null : toNewTaskValues(newTaskQuery);
  const pickedTasks = toPickedTasks(input);
  const { filter, sorts } = toDraftQuery(context);
  const filterBuilderProps: FilterBuilderProps<TaskViewProperty> = {
    filter,
    fields: toTaskFilterFields(allTasks),
    matchText: toMatchCountText(pickedTasks.length, input.tasks.length),
    onEdit: edit => send({ type: 'filterEdited', edit }),
  };

  const sortListProps: SortListProps<TaskViewSort['property']> = {
    sorts,
    fields: taskSortFields,
    onEdit: edit => send({ type: 'sortsEdited', edit }),
  };
  const saveViewProps = toSaveViewProps(snapshot, send);
  const viewAutosaveProps = toViewAutosaveProps(snapshot, send);

  return {
    isQueried,
    conditionCount: toConditionCount(filter),
    chosenName: chosenView?.name ?? allTasksName,
    newTaskValues,
    isNarrowed: isQueried || search.trim() !== '',
    search,
    pickedTasks,
    viewListProps,
    filterBuilderProps,
    sortListProps,
    saveViewProps,
    viewAutosaveProps,
    renameViewProps,
    deleteViewProps,
    searchTasks(text: string): void {
      send({ type: 'searched', search: text });
    },
  };
}

function toViewAutosaveProps(
  snapshot: TaskViewPickerSnapshot,
  send: (event: TaskViewPickerEvent) => void
): ViewAutosaveProps {
  const status = toTaskViewSaveStatus(snapshot);
  const isResetShown = isViewChangedSinceOpened(snapshot.context);
  const isStatusShown = isResetShown || status !== 'saved';
  const statusText = isStatusShown ? VIEW_SAVE_STATUS_TEXTS[status] : null;
  return {
    statusText: snapshot.context.isDeletedElsewhere ? VIEW_DELETED_ELSEWHERE_MESSAGE : statusText,
    isResetShown,
    onReset: () => send({ type: 'viewReset' }),
  };
}

function toSaveViewProps(
  snapshot: TaskViewPickerSnapshot,
  send: (event: TaskViewPickerEvent) => void
): SaveViewProps {
  const { context } = snapshot;
  const nameProblem = context.saveProblems.find(problem => problem.field === 'name');
  const filterProblem = context.saveProblems.find(problem => problem.field === 'filter');
  const failure = context.hasSaveFailed ? SAVE_FAILED_MESSAGE : null;
  return {
    isEdited: isNewViewEdited(context),
    isOpen: context.isSaveOpen,
    isSaving: isCreatingTaskView(snapshot),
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

function useSaveOnLeave(actorRef: TaskViewPickerActorRef, taskViewApi: TaskViewApiInterface): void {
  useEffect(
    () => () => {
      const snapshot = actorRef.getSnapshot();
      const isPending = isTaskViewSavePending(snapshot);
      const requests = toPendingTaskViewSave(snapshot.context, isPending);
      const { signal } = new AbortController();
      for (const request of requests) {
        void taskViewApi.updateTaskView(request, signal).catch(() => undefined);
      }
    },
    [actorRef, taskViewApi]
  );
}
