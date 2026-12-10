import type { TaskScreenState } from '@run-my-day/core/task-screen';

import type { RpcClient } from '../api/api.domain';

export interface TaskApiClientInput {
  rpcClient: RpcClient;
}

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
