import { isManualSort } from '@run-my-day/core/task-view';
import type { TaskScreenState } from '@run-my-day/core/task-screen';
import { useState } from 'react';

import { useShareViewValues } from '../../navigation/hooks/use-share-view-values.hook';
import { TaskQuerySheets } from '../../task-view/components/TaskQuerySheets.component';
import { TaskViewDialogs } from '../../task-view/components/TaskViewDialogs.component';
import { TaskViewLine } from '../../task-view/components/TaskViewLine.component';
import { TaskViewQueryLine } from '../../task-view/components/TaskViewQueryLine.component';
import { useTaskViewPicker } from '../../task-view/hooks/use-task-view-picker.hook';
import type { TaskQuerySheet } from '../../task-view/task-view.domain';
import { useTaskScreen } from '../hooks/use-task-screen.hook';
import type { TaskListView } from '../task.domain';
import { TaskListMessage } from './TaskListMessage.component';
import { TaskList } from './TaskList.component';

export function TasksScreen() {
  const { state, allItems, items, areDoneAndCanceledShown, refreshTasks, showDoneAndCanceled } =
    useTaskScreen();
  const picker = useTaskViewPicker(allItems, items, state.dayAndTimeHistory);
  const [openSheet, setOpenSheet] = useState<TaskQuerySheet | null>(null);
  useShareViewValues(picker.newTaskValues);
  const { pickedTasks, conditionCount, sortListProps } = picker;
  const view = toTaskListView(state, pickedTasks.length, picker.isNarrowed);

  if (view === 'loading' || view === 'loadFailed' || view === 'empty') {
    return <TaskListMessage view={view} onRetry={refreshTasks} />;
  }

  return (
    <>
      <TaskViewLine
        chosenName={picker.chosenName}
        count={pickedTasks.length}
        viewListProps={picker.viewListProps}
        search={picker.search}
        onSearch={picker.searchTasks}
        conditionCount={conditionCount}
        sortCount={sortListProps.sorts.length}
        areDoneAndCanceledShown={picker.isQueried ? null : areDoneAndCanceledShown}
        onShowDoneAndCanceled={showDoneAndCanceled}
        onOpenSheet={setOpenSheet}
      />
      <TaskViewQueryLine
        conditionCount={conditionCount}
        sortCount={sortListProps.sorts.length}
        isManual={isManualSort(sortListProps.sorts)}
        saveViewProps={picker.saveViewProps}
        viewAutosaveProps={picker.viewAutosaveProps}
        onOpenSheet={setOpenSheet}
      />
      {view === 'tasks' ? (
        <TaskList tasks={pickedTasks} moveTask={picker.moveTask} />
      ) : (
        <TaskListMessage view={view} onRetry={refreshTasks} />
      )}
      <TaskQuerySheets
        openSheet={openSheet}
        filterBuilderProps={picker.filterBuilderProps}
        sortListProps={sortListProps}
        orderQuestionProps={picker.orderQuestionProps}
        onClose={() => setOpenSheet(null)}
      />
      <TaskViewDialogs
        saveViewProps={picker.saveViewProps}
        renameViewProps={picker.renameViewProps}
        deleteViewProps={picker.deleteViewProps}
      />
    </>
  );
}

function toTaskListView(
  { phase, tasks }: TaskScreenState,
  pickedCount: number,
  isNarrowed: boolean
): TaskListView {
  if (phase === 'loadFailed') {
    return phase;
  }

  if (tasks.length === 0) {
    return phase === 'loading' ? 'loading' : 'empty';
  }

  if (pickedCount > 0) {
    return 'tasks';
  }

  return isNarrowed ? 'noMatch' : 'allHidden';
}
