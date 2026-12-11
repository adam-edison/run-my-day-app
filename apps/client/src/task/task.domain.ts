import type { Task } from '@run-my-day/core/task';

import type { ServerConnectionInterface } from '../server-connection/server-connection.domain';

export interface TaskApiClientInput {
  serverConnection: ServerConnectionInterface;
}

export interface TaskListProps {
  tasks: Pick<Task, 'id' | 'title'>[];
  isLoading: boolean;
  loadFailed: boolean;
  onRetry: () => void;
}

export interface AddTaskFormProps {
  title: string;
  titleError: string | null;
  saveError: string | null;
  canAddTask: boolean;
  isSaving: boolean;
  saveUnconfirmed: boolean;
  onChangeTitle: (title: string) => void;
  onSubmitTask: () => void;
  onRefreshTasks: () => void;
}
