import { isManualSort } from '@run-my-day/core/task-view';
import type { TaskScreenState } from '@run-my-day/core/task-screen';
import { useState } from 'react';

import { useLabelChange } from '../../label/hooks/use-label-change.hook';
import { QuerySheets } from '../../list-query/components/QuerySheets.component';
import type { QuerySheet } from '../../list-query/list-query.domain';
import { ClosableToast } from '../../layout/components/ClosableToast.component';
import { useScreenToast } from '../../layout/hooks/use-screen-toast.hook';
import { useShareViewValues } from '../../navigation/hooks/use-share-view-values.hook';
import { OrderQuestion } from '../../task-view/components/OrderQuestion.component';
import { TaskViewDialogs } from '../../task-view/components/TaskViewDialogs.component';
import { TaskViewLimitSheet } from '../../task-view/components/TaskViewLimitSheet.component';
import { TaskViewLine } from '../../task-view/components/TaskViewLine.component';
import { TaskViewQueryLine } from '../../task-view/components/TaskViewQueryLine.component';
import { useOpenPlan } from '../../task-view/hooks/use-open-plan.hook';
import { useTaskViewPicker } from '../../task-view/hooks/use-task-view-picker.hook';
import { useTaskViews } from '../../task-view/hooks/use-task-views.hook';
import { useTaskMenu } from '../hooks/use-task-menu.hook';
import { useTaskScreen } from '../hooks/use-task-screen.hook';
import { useTooLongSteps } from '../hooks/use-too-long-steps.hook';
import type { TaskListView, TasksScreenProps } from '../task.domain';
import { DueDialog } from './DueDialog.component';
import { TaskListMessage } from './TaskListMessage.component';
import { TaskList } from './TaskList.component';
import { TaskMenu } from './TaskMenu.component';

export function TasksScreen({ openedViewId }: TasksScreenProps) {
  const taskViews = useTaskViews(openedViewId);
  const list = useTaskScreen(taskViews.listQuery);
  const { state, areDoneAndCanceledShown, refreshTasks, showDoneAndCanceled } = list;
  useLabelChange(taskViews.labelList, refreshTasks);
  const picker = useTaskViewPicker(taskViews, { page: state.page, query: list.query });
  const menu = useTaskMenu(state.page, refreshTasks);
  useScreenToast(<ClosableToast {...menu.toastProps} />);
  const openPlan = useOpenPlan(taskViews, menu.forgetChanges);
  const [openSheet, setOpenSheet] = useState<QuerySheet | null>(null);
  useShareViewValues(picker.newTaskValues);
  const { matchCount, conditionCount, sortListProps, viewLimitProps } = picker;
  const view = toTaskListView(state, picker.isNarrowed);
  const viewId = list.query.view?.id ?? null;
  const tooLongProps = useTooLongSteps(state.page, viewId, viewLimitProps.onChange);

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
          tooLongProps={tooLongProps}
          moveTask={picker.moveTask}
          onEndReached={list.loadMoreTasks}
          onHoldTask={menu.open}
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
      <TaskViewDialogs
        saveViewProps={picker.saveViewProps}
        renameViewProps={picker.renameViewProps}
        deleteViewProps={picker.deleteViewProps}
        labelDialogsProps={picker.labelDialogsProps}
      />
    </>
  );
}

function toTaskListView({ phase, page }: TaskScreenState, isNarrowed: boolean): TaskListView {
  if (phase === 'loadFailed') {
    return phase;
  }

  if (page === null || page.savedCount === 0) {
    return phase === 'loading' ? 'loading' : 'empty';
  }

  if (page.matchCount + page.afterLimitCount + page.tooLongSteps.length > 0) {
    return 'tasks';
  }

  return isNarrowed ? 'noMatch' : 'allHidden';
}
