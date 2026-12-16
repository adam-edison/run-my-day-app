import { vi } from 'vitest';
import { createActor, waitFor } from 'xstate';

import type { TaskView } from '../../../src/task-view/task-view.domain';
import {
  createTaskViewPickerMachine,
  type TaskViewApiInterface,
} from '../../../src/task-view-picker/task-view-picker';

export async function startTaskViewPicker({
  taskViews = [],
  createTaskView = vi.fn<TaskViewApiInterface['createTaskView']>(),
  updateTaskView = vi.fn<TaskViewApiInterface['updateTaskView']>(),
}: {
  taskViews?: TaskView[];
  createTaskView?: TaskViewApiInterface['createTaskView'];
  updateTaskView?: TaskViewApiInterface['updateTaskView'];
}) {
  const taskViewApi = {
    listTaskViews: vi.fn().mockResolvedValue(taskViews),
    listRoutineTaskIds: vi.fn().mockResolvedValue([]),
    createTaskView,
    updateTaskView,
  };
  const actor = createActor(createTaskViewPickerMachine(taskViewApi));
  actor.start();
  await waitFor(actor, snapshot => snapshot.matches('ready'));
  return actor;
}
