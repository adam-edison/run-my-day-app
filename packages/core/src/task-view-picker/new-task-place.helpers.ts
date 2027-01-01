import type { NewTaskPlace, NewTaskPlaceInput } from './new-task-place.domain';
import { isNewViewEdited } from './task-view-picker-status.helpers';

export function toNewTaskPlace({ context, placedTasks, taskId }: NewTaskPlaceInput): NewTaskPlace {
  const index = placedTasks.findIndex(task => task.id === taskId);

  if (index >= 0) {
    return { type: 'openList', index };
  }

  const isViewUnedited = context.chosenViewId !== null && !isNewViewEdited(context);
  return { type: isViewUnedited ? 'allTasks' : 'hidden' };
}
