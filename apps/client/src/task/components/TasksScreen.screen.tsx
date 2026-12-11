import type { Task, TaskRejection } from '@run-my-day/core/task';
import type { TaskScreenState } from '@run-my-day/core/task-screen';

import { AddForm } from '../../form/components/AddForm.component';
import { Card } from '../../layout/components/Card.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { useTaskScreen } from '../hooks/use-task-screen.hook';
import { DoneAndCanceledSwitch } from './DoneAndCanceledSwitch.component';
import type { TaskListView } from '../task.domain';
import { ADD_TASK_TEXTS } from '../task.messages';
import { TaskList } from './TaskList.component';

const saveErrors: Record<TaskRejection, string> = {
  invalidTitle: 'The server rejected this title. Edit it and try again.',
  unauthorized: 'Your session has expired. Sign out and sign in again to add this task.',
  forbidden: 'You do not have permission to add tasks.',
};

export function TasksScreen() {
  const {
    state,
    shownTasks,
    areDoneAndCanceledShown,
    changeTitle,
    submitTask,
    refreshTasks,
    showDoneAndCanceled,
  } = useTaskScreen();

  const taskListView = toTaskListView(state, shownTasks);

  return (
    <Card>
      <ThemedText role="heading" aria-level={2} variant="sectionTitle">
        Tasks
      </ThemedText>
      <AddForm
        texts={ADD_TASK_TEXTS}
        value={state.title}
        fieldError={state.titleError}
        saveError={state.saveRejection === null ? null : saveErrors[state.saveRejection]}
        canAdd={state.phase === 'ready'}
        isSaving={state.phase === 'saving'}
        saveUnconfirmed={state.phase === 'saveUnconfirmed'}
        onChangeValue={changeTitle}
        onSubmit={submitTask}
        onRefresh={refreshTasks}
      />
      <DoneAndCanceledSwitch isOn={areDoneAndCanceledShown} onChange={showDoneAndCanceled} />
      <TaskList view={taskListView} tasks={shownTasks} onRetry={refreshTasks} />
    </Card>
  );
}

function toTaskListView({ phase, tasks }: TaskScreenState, shownTasks: Task[]): TaskListView {
  if (phase === 'loading' || phase === 'loadFailed') {
    return phase;
  }

  if (tasks.length === 0) {
    return 'empty';
  }

  if (shownTasks.length === 0) {
    return 'allHidden';
  }

  return 'tasks';
}
