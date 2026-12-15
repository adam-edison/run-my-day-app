import type { TaskPriority } from '@run-my-day/core/task';

export interface PriorityMark {
  text: string;
  spoken: string;
}

export interface PriorityMarkProps {
  priority: Exclude<TaskPriority, 'none'>;
}

export interface PriorityMenuProps {
  priority: TaskPriority;
  canEdit: boolean;
  onChangePriority: (priority: TaskPriority) => void;
}
