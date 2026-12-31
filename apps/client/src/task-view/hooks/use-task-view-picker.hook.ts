import { toDueCalendarSettings } from '@run-my-day/core/due-dialog';
import type { TaskViewProperty } from '@run-my-day/core/task-view';
import { toConditionCount } from '@run-my-day/core/list-query';
import { emptyNewTaskDraft } from '@run-my-day/core/task';
import { emptyTaskListPage, type TaskListCounts } from '@run-my-day/core/task-screen';
import {
  type BuiltInTaskView,
  builtInTaskViews,
  isCreatingTaskView,
  isNewViewEdited,
  type TaskViewChoice,
  type TaskViewPickerEvent,
  type TaskViewPickerSnapshot,
  toDraftQuery,
  toFoundChoices,
  toKnownViews,
  toNewTaskValues,
  toTaskViewPickerPhase,
} from '@run-my-day/core/task-view-picker';

import { useAppClients } from '../../app.context';
import type { FilterBuilderProps } from '../../list-query/list-query.domain';
import { toTaskFilterFields } from '../components/task-filter-fields';
import {
  allTasksName,
  type LoadedTaskList,
  type SaveViewProps,
  type TaskViewListProps,
  type TaskViews,
} from '../task-view.domain';
import { SAVE_FAILED_MESSAGE, toMatchCountText } from '../task-view.messages';
import { useLabelViews } from './use-label-views.hook';
import { useManualOrder } from './use-manual-order.hook';
import { useTaskViewManage } from './use-task-view-manage.hook';
import { useViewLimit } from './use-view-limit.hook';

export function useTaskViewPicker(taskViews: TaskViews, list: LoadedTaskList) {
  const { snapshot, send, viewAutosaveProps, shownQuery, labelList } = taskViews;
  const { deviceTimeZone, clock } = useAppClients();
  const manage = useTaskViewManage(snapshot, send);
  const labelManage = useLabelViews(labelList);
  const manualOrder = useManualOrder(taskViews, list);
  const viewLimitProps = useViewLimit(snapshot, send);
  const { renameViewProps, deleteViewProps } = manage;

  const page = list.page ?? emptyTaskListPage;
  const { context } = snapshot;
  const { chosenViewId, search, find } = context;
  const chosenView = toKnownViews(context).find(view => view.id === chosenViewId) ?? null;
  const { isQueried } = shownQuery;
  const { viewCounts, matchCount, queriedCount, allTasksCount, dayAndTimeHistory } = page;
  const builtInChoices = toChoices(builtInTaskViews, viewCounts);
  const choices = toChoices(context.taskViews, viewCounts);

  const viewListProps: TaskViewListProps = {
    labelViews: labelManage.labelViews,
    phase: toTaskViewPickerPhase(snapshot),
    allTasksCount,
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
    onRetry: taskViews.refresh,
  };

  const { today } = toDueCalendarSettings({
    dayAndTimeHistory,
    deviceTimeZone: deviceTimeZone.readTimeZone(),
    now: clock.now().toISOString(),
  });
  const { filter: shownFilter } = shownQuery.query;
  const { labels } = labelList;
  const newTaskQuery = { filter: shownFilter, defaults: emptyNewTaskDraft, labels, today };
  const newTaskValues = chosenView === null ? null : toNewTaskValues(newTaskQuery);
  const { filter } = toDraftQuery(context);
  const filterBuilderProps: FilterBuilderProps<TaskViewProperty> = {
    filter,
    fields: toTaskFilterFields(labelList),
    matchText: toMatchCountText(matchCount, queriedCount),
    onEdit: edit => send({ type: 'filterEdited', edit }),
  };

  const saveViewProps = toSaveViewProps(snapshot, send);

  return {
    isQueried,
    conditionCount: toConditionCount(filter),
    chosenName: chosenView?.name ?? allTasksName,
    newTaskValues,
    isNarrowed: isQueried || search.trim() !== '',
    search,
    matchCount,
    viewListProps,
    filterBuilderProps,
    ...manualOrder,
    viewLimitProps,
    saveViewProps,
    viewAutosaveProps,
    renameViewProps,
    deleteViewProps,
    labelDialogsProps: labelManage.dialogsProps,
    searchTasks(text: string): void {
      send({ type: 'searched', search: text });
    },
  };
}

function toChoices(
  views: BuiltInTaskView[],
  counts: TaskListCounts['viewCounts']
): TaskViewChoice[] {
  return views.map(({ id, name }) => ({ id, name, count: counts[id] ?? 0 }));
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
