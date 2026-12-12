import type { TaskRejection } from '@run-my-day/core/task';
import type { TaskScreenState } from '@run-my-day/core/task-screen';

import { Card } from '../../layout/components/Card.component';
import { useScreenCount } from '../../layout/hooks/use-screen-count.hook';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { useTaskScreen } from '../hooks/use-task-screen.hook';
import { AddTaskForm } from './AddTaskForm.component';
import type { TaskListView } from '../task.domain';
import { TaskList } from './TaskList.component';

const saveErrors: Record<TaskRejection, string> = {
  invalidTitle: 'The server rejected this title. Edit it and try again.',
  unauthorized: 'Your session has expired. Sign out and sign in again to add this task.',
  forbidden: 'You do not have permission to add tasks.',
};

export function TasksScreen() {
  const { state, items, changeTitle, submitTask, refreshTasks } = useTaskScreen();

  const taskListView = toTaskListView(state);
  const isLoaded = taskListView === 'tasks' || taskListView === 'empty';
  useScreenCount(isLoaded ? items.length : null);

  return (
    <Card>
      <ThemedText role="heading" aria-level={2} variant="sectionTitle">
        Tasks
      </ThemedText>
      <AddTaskForm
        title={state.title}
        titleError={state.titleError}
        saveError={state.saveRejection === null ? null : saveErrors[state.saveRejection]}
        canAddTask={state.phase === 'ready'}
        isSaving={state.phase === 'saving'}
        saveUnconfirmed={state.phase === 'saveUnconfirmed'}
        onChangeTitle={changeTitle}
        onSubmitTask={submitTask}
        onRefreshTasks={refreshTasks}
      />
      <TaskList view={taskListView} tasks={items} onRetry={refreshTasks} />
    </Card>
  );
}

function toTaskListView({ phase, tasks }: TaskScreenState): TaskListView {
  if (phase === 'loading' || phase === 'loadFailed') {
    return phase;
  }

  if (tasks.length === 0) {
    return 'empty';
  }

  return 'tasks';
}
