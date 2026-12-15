import type { TaskScreenState } from '@run-my-day/core/task-screen';
import { useState } from 'react';
import { View } from 'react-native';

import { SearchField } from '../../form/components/SearchField.component';
import { Card } from '../../layout/components/Card.component';
import { useScreenCount } from '../../layout/hooks/use-screen-count.hook';
import { FilterBuilder } from '../../task-view/components/FilterBuilder.component';
import { FilterToggle } from '../../task-view/components/FilterToggle.component';
import { TaskViewList } from '../../task-view/components/TaskViewList.component';
import { TaskViewSheet } from '../../task-view/components/TaskViewSheet.component';
import { useTaskViewPicker } from '../../task-view/hooks/use-task-view-picker.hook';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { useScreenSizeName } from '../../theme/hooks/use-screen-size-name.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { spacing } from '../../theme/theme.domain';
import { useTaskScreen } from '../hooks/use-task-screen.hook';
import { AddTaskForm } from './AddTaskForm.component';
import { DoneAndCanceledSwitch } from './DoneAndCanceledSwitch.component';
import type { TaskListView } from '../task.domain';
import { TaskList } from './TaskList.component';
import { TASKS_REFRESH_UNCONFIRMED_MESSAGE, toTaskSaveError } from '../task.messages';

export function TasksScreen() {
  const styles = useStyles();
  const isPhone = useScreenSizeName() === 'phone';
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const {
    state,
    allItems,
    items,
    areDoneAndCanceledShown,
    changeTitle,
    submitTask,
    refreshTasks,
    showDoneAndCanceled,
  } = useTaskScreen();
  const picker = useTaskViewPicker(allItems, items, state.dayAndTimeHistory);
  const { chosenName, viewListProps } = picker;
  const taskListView = toTaskListView(state, picker.pickedTasks.length, picker.isNarrowed);
  const isLoaded = taskListView !== 'loading' && taskListView !== 'loadFailed';
  useScreenCount(isLoaded ? picker.pickedTasks.length : null);

  const card = (
    <Card style={styles.card}>
      {isPhone ? (
        <TaskViewSheet {...viewListProps} chosenName={chosenName} />
      ) : (
        <ThemedText role="heading" aria-level={2} variant="sectionTitle">
          {chosenName}
        </ThemedText>
      )}
      <AddTaskForm
        title={state.title}
        titleError={state.titleError}
        saveError={toTaskSaveError(state.saveRejection)}
        canAddTask={state.phase === 'ready'}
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
        onChangeTitle={changeTitle}
        onSubmitTask={submitTask}
      />
      <View style={styles.toolbar}>
        <SearchField
          label="Search tasks"
          value={picker.search}
          style={styles.search}
          onChangeText={picker.searchTasks}
        />
        <FilterToggle
          count={picker.conditionCount}
          isOpen={isFilterOpen}
          onToggle={() => setIsFilterOpen(!isFilterOpen)}
        />
      </View>
      {isFilterOpen && <FilterBuilder {...picker.filterBuilderProps} />}
      {!picker.isQueried && (
        <DoneAndCanceledSwitch isOn={areDoneAndCanceledShown} onChange={showDoneAndCanceled} />
      )}
      <TaskList view={taskListView} tasks={picker.pickedTasks} onRetry={refreshTasks} />
    </Card>
  );

  if (isPhone) {
    return card;
  }

  return (
    <View style={styles.columns}>
      <View style={styles.panel}>
        <TaskViewList {...viewListProps} />
      </View>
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
  columns: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.xxl },
  panel: { width: 260, paddingTop: spacing.xxl },
  card: { flex: 1, minWidth: 0 },
  toolbar: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  search: { flex: 1, minWidth: 0 },
}));
