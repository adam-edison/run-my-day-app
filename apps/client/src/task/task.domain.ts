import type { Task } from '@run-my-day/core/task';

import type { ServerConnectionInterface } from '../server-connection/server-connection.domain';

export interface TaskApiClientInput {
  serverConnection: ServerConnectionInterface;
}

type TaskTitle = Pick<Task, 'id' | 'title'>;

export type TaskListView = 'loading' | 'loadFailed' | 'empty' | 'tasks';

export interface TaskListProps {
  view: TaskListView;
  tasks: TaskTitle[];
  onRetry: () => void;
}

export interface TaskLoadFailureProps {
  onRetry: () => void;
}

export interface TaskItemsProps {
  tasks: TaskTitle[];
}

export interface TaskEditorScreenProps {
  id: string;
  onDone: () => void;
}

export interface TaskEditorFormProps {
  title: string;
  titleError: string | null;
  errorMessage: string | null;
  canEdit: boolean;
  isSaving: boolean;
  onChangeTitle: (title: string) => void;
  onSave: () => void;
}

export interface DeleteTaskConfirmationProps {
  isDeleting: boolean;
  onConfirm: () => void;
  onCancel: () => void;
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
