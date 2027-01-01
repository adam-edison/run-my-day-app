import type { PlacedTask } from '../task-view/task-view.domain';
import type { TaskViewPickerContext } from './task-view-picker.domain';

export interface NewTaskPlaceInput {
  context: TaskViewPickerContext;
  placedTasks: Pick<PlacedTask, 'id'>[];
  taskId: string;
}

export type NewTaskPlace =
  { type: 'openList'; index: number } | { type: 'allTasks' } | { type: 'hidden' };
