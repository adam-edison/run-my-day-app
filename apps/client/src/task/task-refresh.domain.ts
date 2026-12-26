import type { Task } from '@run-my-day/core/task';
import type { TaskEditorApiInterface } from '@run-my-day/core/task-editor';

export interface RefreshedTaskRead {
  taskApi: TaskEditorApiInterface;
  id: string;
  signal: AbortSignal;
  onRefresh: (task: Task) => void;
}
