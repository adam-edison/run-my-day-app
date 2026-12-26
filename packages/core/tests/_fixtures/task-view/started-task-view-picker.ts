import { vi } from 'vitest';
import { createActor, waitFor } from 'xstate';

import type { TaskView } from '../../../src/task-view/task-view.domain';
import {
  createTaskViewPickerMachine,
  type TaskViewApiInterface,
} from '../../../src/task-view-picker/task-view-picker';

export async function startTaskViewPicker({
  taskViews = [],
  listTaskViews = vi.fn<TaskViewApiInterface['listTaskViews']>().mockResolvedValue(taskViews),
  createTaskView = vi.fn<TaskViewApiInterface['createTaskView']>(),
  updateTaskView = vi.fn<TaskViewApiInterface['updateTaskView']>(),
  renameTaskView = vi.fn<TaskViewApiInterface['renameTaskView']>(),
  deleteTaskView = vi.fn<TaskViewApiInterface['deleteTaskView']>(),
  saveManualOrder = vi.fn<TaskViewApiInterface['saveManualOrder']>(),
  addToManualOrder = vi.fn<TaskViewApiInterface['addToManualOrder']>(),
}: {
  taskViews?: TaskView[];
  listTaskViews?: TaskViewApiInterface['listTaskViews'];
  createTaskView?: TaskViewApiInterface['createTaskView'];
  updateTaskView?: TaskViewApiInterface['updateTaskView'];
  renameTaskView?: TaskViewApiInterface['renameTaskView'];
  deleteTaskView?: TaskViewApiInterface['deleteTaskView'];
  saveManualOrder?: TaskViewApiInterface['saveManualOrder'];
  addToManualOrder?: TaskViewApiInterface['addToManualOrder'];
}) {
  const taskViewApi = {
    listTaskViews,
    listRoutineTaskIds: vi.fn().mockResolvedValue([]),
    createTaskView,
    updateTaskView,
    renameTaskView,
    deleteTaskView,
    saveManualOrder,
    addToManualOrder,
  };
  const actor = createActor(createTaskViewPickerMachine(taskViewApi));
  actor.start();
  await waitFor(actor, snapshot => snapshot.matches('ready'));
  return actor;
}
