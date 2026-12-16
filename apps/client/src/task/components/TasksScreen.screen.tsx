import type { Task } from '@run-my-day/core/task';
import type { TaskScreenState } from '@run-my-day/core/task-screen';

import { Card } from '../../layout/components/Card.component';
import { useScreenCount } from '../../layout/hooks/use-screen-count.hook';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { useTaskScreen } from '../hooks/use-task-screen.hook';
import { AddTaskForm } from './AddTaskForm.component';
import { DoneAndCanceledSwitch } from './DoneAndCanceledSwitch.component';
import type { TaskListView } from '../task.domain';
import { TaskList } from './TaskList.component';
import { TASKS_REFRESH_UNCONFIRMED_MESSAGE, toTaskSaveError } from '../task.messages';

export function TasksScreen() {
  const {
    state,
    items,
    areDoneAndCanceledShown,
    changeTitle,
    submitTask,
    refreshTasks,
    showDoneAndCanceled,
  } = useTaskScreen();

  const taskListView = toTaskListView(state, items);
  const isLoaded = taskListView !== 'loading' && taskListView !== 'loadFailed';
  useScreenCount(isLoaded ? items.length : null);

  return (
    <Card>
      <ThemedText role="heading" aria-level={2} variant="sectionTitle">
        Tasks
      </ThemedText>
      <AddTaskForm
        title={state.title}
        titleError={state.titleError}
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
        onChangeTitle={changeTitle}
        onSubmitTask={submitTask}
      />
      <DoneAndCanceledSwitch isOn={areDoneAndCanceledShown} onChange={showDoneAndCanceled} />
      <TaskList view={taskListView} tasks={items} onRetry={refreshTasks} />
    </Card>
  );
}

function toTaskListView({ phase, tasks }: TaskScreenState, items: Task[]): TaskListView {
  if (phase === 'loading' || phase === 'loadFailed') {
    return phase;
  }

  if (tasks.length === 0) {
    return 'empty';
  }

  if (items.length === 0) {
    return 'allHidden';
  }

  return 'tasks';
}
