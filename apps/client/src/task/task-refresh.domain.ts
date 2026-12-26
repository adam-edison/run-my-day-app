import type { Task } from '@run-my-day/core/task';
import type { TaskDraft, TaskEditorApiInterface } from '@run-my-day/core/task-editor';

export interface KeptTaskDraft {
  saved: TaskDraft;
  draft: TaskDraft;
}

export interface RefreshedTaskRead {
  taskApi: TaskEditorApiInterface;
  id: string;
  signal: AbortSignal;
  onRefresh: (task: Task) => void;
}
