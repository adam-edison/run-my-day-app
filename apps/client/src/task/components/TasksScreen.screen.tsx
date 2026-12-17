import { emptyNewTaskDraft } from '@run-my-day/core/task';
import type { TaskScreenState } from '@run-my-day/core/task-screen';
import { toNewTaskValues } from '@run-my-day/core/task-view-picker';
import { View } from 'react-native';

import { Card } from '../../layout/components/Card.component';
import { useScreenCount } from '../../layout/hooks/use-screen-count.hook';
import { TaskViewList } from '../../task-view/components/TaskViewList.component';
import { TaskViewTitle } from '../../task-view/components/TaskViewTitle.component';
import { TaskViewTools } from '../../task-view/components/TaskViewTools.component';
import { useTaskViewPicker } from '../../task-view/hooks/use-task-view-picker.hook';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { useScreenSizeName } from '../../theme/hooks/use-screen-size-name.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { spacing } from '../../theme/theme.domain';
import { useTaskScreen } from '../hooks/use-task-screen.hook';
import { DoneAndCanceledSwitch } from './DoneAndCanceledSwitch.component';
import type { TaskListView } from '../task.domain';
import { QuickAddForm } from './QuickAddForm.component';
import { TaskList } from './TaskList.component';
import { TASKS_REFRESH_UNCONFIRMED_MESSAGE, toTaskSaveError } from '../task.messages';

export function TasksScreen() {
  const styles = useStyles();
  const isPhone = useScreenSizeName() === 'phone';
  const {
    state,
    newTask,
    calendarSettings,
    allItems,
    items,
    areDoneAndCanceledShown,
    submitTask,
    refreshTasks,
    showDoneAndCanceled,
  } = useTaskScreen();
  const picker = useTaskViewPicker(allItems, items, state.dayAndTimeHistory);
  const { chosenName, viewListProps, newTaskFilter } = picker;
  const newTaskValues =
    newTaskFilter === null
      ? null
      : toNewTaskValues({
          filter: newTaskFilter,
          defaults: emptyNewTaskDraft,
          today: calendarSettings.today,
        });
  const taskListView = toTaskListView(state, picker.pickedTasks.length, picker.isNarrowed);
  const isLoaded = taskListView !== 'loading' && taskListView !== 'loadFailed';
  useScreenCount(isLoaded ? picker.pickedTasks.length : null);

  const card = (
    <Card style={styles.card}>
      {isPhone ? (
        <TaskViewTitle {...viewListProps} chosenName={chosenName} />
      ) : (
        <ThemedText role="heading" aria-level={2} variant="sectionTitle">
          {chosenName}
        </ThemedText>
      )}
      <QuickAddForm
        draft={newTask.toDraft(newTaskValues)}
        titleError={state.titleError}
        dueError={state.dueError}
        saveError={toTaskSaveError(state.saveRejection)}
        canAddTask={state.phase === 'ready' || state.phase === 'saving'}
        isSaving={state.phase === 'saving'}
        unconfirmedSave={
          state.phase === 'saveUnconfirmed'
            ? {
                message: TASKS_REFRESH_UNCONFIRMED_MESSAGE,
                actionTitle: 'Refresh tasks',
                onAction: refreshTasks,
              }
            : null
        }
        calendarSettings={calendarSettings}
        onChangeTitle={newTask.changeTitle}
        onChangeStatus={newTask.changeStatus}
        onChangePriority={newTask.changePriority}
        onChangeDue={newTask.changeDue}
        onAddTask={() => submitTask(newTaskValues)}
        closeLabel="Clear"
        onClose={newTask.discard}
      />
      <TaskViewTools
        search={picker.search}
        conditionCount={picker.conditionCount}
        filterBuilderProps={picker.filterBuilderProps}
        sortListProps={picker.sortListProps}
        saveViewProps={picker.saveViewProps}
        viewAutosaveProps={picker.viewAutosaveProps}
        renameViewProps={picker.renameViewProps}
        deleteViewProps={picker.deleteViewProps}
        onSearch={picker.searchTasks}
      />
      {!picker.isQueried && (
        <DoneAndCanceledSwitch isOn={areDoneAndCanceledShown} onChange={showDoneAndCanceled} />
      )}
      <TaskList view={taskListView} tasks={picker.pickedTasks} onRetry={refreshTasks} />
    </Card>
  );

  return (
    <View style={isPhone ? styles.stack : styles.columns}>
      {!isPhone && (
        <View style={styles.panel}>
          <TaskViewList {...viewListProps} />
        </View>
      )}
      {card}
    </View>
  );
}

function toTaskListView(
  { phase, tasks }: TaskScreenState,
  pickedCount: number,
  isNarrowed: boolean
): TaskListView {
  if (phase === 'loading' || phase === 'loadFailed') {
    return phase;
  }

  if (tasks.length === 0) {
    return 'empty';
  }

  if (pickedCount > 0) {
    return 'tasks';
  }

  return isNarrowed ? 'noMatch' : 'allHidden';
}

const useStyles = themedStyles(() => ({
  stack: { flex: 1 },
  columns: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.xxl },
  panel: { width: 260, paddingTop: spacing.xxl },
  card: { flex: 1, minWidth: 0 },
}));
