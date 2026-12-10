import type { TaskScreenState } from '@run-my-day/core/task-screen';

export interface TaskListProps {
  state: TaskScreenState;
  onRetry: () => void;
}

export interface AddTaskFormProps {
  state: TaskScreenState;
  onChangeTitle: (title: string) => void;
  onSubmitTask: () => void;
  onRefreshTasks: () => void;
}
