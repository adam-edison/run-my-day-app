import { isManualSort } from '@run-my-day/core/task-view';
import { type TaskScreenState, toListedCount } from '@run-my-day/core/task-screen';
import { skippedTaskView } from '@run-my-day/core/task-view-picker';
import { useState } from 'react';

import { useLabelChange } from '../../label/hooks/use-label-change.hook';
import { QuerySheets } from '../../list-query/components/QuerySheets.component';
import type { QuerySheet } from '../../list-query/list-query.domain';
import { useScreenToast } from '../../layout/hooks/use-screen-toast.hook';
import { useShareViewLimit } from '../../navigation/hooks/use-share-view-limit.hook';
import { useShareViewValues } from '../../navigation/hooks/use-share-view-values.hook';
import { OrderQuestion } from '../../task-view/components/OrderQuestion.component';
import { TaskViewDialogs } from '../../task-view/components/TaskViewDialogs.component';
import { TaskViewLimitSheet } from '../../task-view/components/TaskViewLimitSheet.component';
import { TaskViewLine } from '../../task-view/components/TaskViewLine.component';
import { TaskViewQueryLine } from '../../task-view/components/TaskViewQueryLine.component';
import { useOpenPlan } from '../../task-view/hooks/use-open-plan.hook';
import { useTaskViewPicker } from '../../task-view/hooks/use-task-view-picker.hook';
import { useTaskViews } from '../../task-view/hooks/use-task-views.hook';
import { useAddedTask } from '../hooks/use-added-task.hook';
import { useLongStepSplit } from '../hooks/use-long-step-split.hook';
import { useTaskMenu } from '../hooks/use-task-menu.hook';
import { useTaskScreen } from '../hooks/use-task-screen.hook';
import type { TaskListView, TasksScreenProps } from '../task.domain';
import { DueDialog } from './DueDialog.component';
import { StepSplitSheet } from './StepSplitSheet.component';
import { TaskListMessage } from './TaskListMessage.component';
import { TaskList } from './TaskList.component';
import { TaskMenu } from './TaskMenu.component';
import { TaskMenuToast } from './TaskMenuToast.component';

export function TasksScreen({ openedViewId }: TasksScreenProps) {
  const taskViews = useTaskViews(openedViewId);
  const list = useTaskScreen(taskViews.listQuery);
  const { state, areDoneAndCanceledShown, refreshTasks, showDoneAndCanceled } = list;
  useLabelChange(taskViews.labelList, refreshTasks);
  const picker = useTaskViewPicker(taskViews, { page: state.page, query: list.query });
  const { send, actorRef } = taskViews;
  const { query, revealRow } = list;
  const addedId = useAddedTask({ send, actorRef, query, revealRow });
  const menu = useTaskMenu(state.page, refreshTasks);
  useScreenToast(<TaskMenuToast {...menu.toastProps} />);
  const longStepSplit = useLongStepSplit(state.page, menu.splitStep);
  const openPlan = useOpenPlan(taskViews, menu.forgetChanges);
  const [openSheet, setOpenSheet] = useState<QuerySheet | null>(null);
  useShareViewValues(picker.newTaskValues);
  const { matchCount, conditionCount, sortListProps, viewLimitProps } = picker;
  useShareViewLimit(viewLimitProps.limit);
  const view = toTaskListView(state, picker);

  if (view === 'loading' || view === 'loadFailed' || view === 'empty') {
    return <TaskListMessage view={view} onRetry={refreshTasks} />;
  }

  return (
    <>
      <TaskViewLine
        chosenName={picker.chosenName}
        count={matchCount}
        viewListProps={picker.viewListProps}
        search={picker.search}
        undoControls={menu.undoControls}
        onSearch={picker.searchTasks}
        conditionCount={conditionCount}
        sortCount={sortListProps.sorts.length}
        viewLimitProps={viewLimitProps}
        areDoneAndCanceledShown={picker.isQueried ? null : areDoneAndCanceledShown}
        onShowDoneAndCanceled={showDoneAndCanceled}
        onOpenPlan={openPlan}
        onOpenSheet={setOpenSheet}
      />
      <TaskViewQueryLine
        conditionCount={conditionCount}
        sortCount={sortListProps.sorts.length}
        viewLimitProps={viewLimitProps}
        isManual={isManualSort(sortListProps.sorts)}
        saveViewProps={picker.saveViewProps}
        viewAutosaveProps={picker.viewAutosaveProps}
        onOpenSheet={setOpenSheet}
      />
      {view === 'tasks' ? (
        <TaskList
          parts={list.parts}
          limitUse={list.limitUse}
          fittingLimit={state.page?.fittingLimit ?? null}
          onRaiseLimit={viewLimitProps.onChange}
          moveTask={picker.moveTask}
          highlightedId={addedId}
          onEndReached={list.loadMoreTasks}
          onHoldTask={menu.open}
          onSplitStep={longStepSplit.open}
        />
      ) : (
        <TaskListMessage view={view} onRetry={refreshTasks} />
      )}
      <TaskMenu {...menu.menuProps} />
      {menu.dueDialogProps !== null && <DueDialog {...menu.dueDialogProps} canEdit />}
      <QuerySheets
        openSheet={openSheet}
        filterBuilderProps={picker.filterBuilderProps}
        sortListProps={sortListProps}
        sortDialog={<OrderQuestion {...picker.orderQuestionProps} />}
        onClose={() => setOpenSheet(null)}
      />
      <TaskViewLimitSheet {...viewLimitProps} />
      <StepSplitSheet {...longStepSplit.sheetProps} limit={viewLimitProps.limit} />
      <TaskViewDialogs
        saveViewProps={picker.saveViewProps}
        renameViewProps={picker.renameViewProps}
        deleteViewProps={picker.deleteViewProps}
        labelDialogsProps={picker.labelDialogsProps}
      />
    </>
  );
}

function toTaskListView(
  { phase, page }: TaskScreenState,
  {
    isNarrowed,
    viewListProps,
    saveViewProps,
  }: Pick<ReturnType<typeof useTaskViewPicker>, 'isNarrowed' | 'viewListProps' | 'saveViewProps'>
): TaskListView {
  if (phase === 'loadFailed') {
    return phase;
  }

  if (page === null || page.savedCount === 0) {
    return phase === 'loading' ? 'loading' : 'empty';
  }

  if (toListedCount(page) > 0) {
    return 'tasks';
  }

  const { id } = skippedTaskView;

  const isShown = viewListProps.chosenViewId === id && !saveViewProps.isEdited;

  if (isShown && page.viewCounts[id] === 0) {
    return 'noneSkipped';
  }

  return isNarrowed ? 'noMatch' : 'allHidden';
}
