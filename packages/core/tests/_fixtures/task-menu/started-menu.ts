import { onTestFinished, vi } from 'vitest';
import { createActor } from 'xstate';

import { createTaskMenuMachine, type TaskMenuApiInterface } from '../../../src/task-menu/task-menu';

export function startMenu(changeId: string) {
  const taskApi = {
    saveTask: vi.fn<TaskMenuApiInterface['saveTask']>(),
    moveToNextDate: vi.fn<TaskMenuApiInterface['moveToNextDate']>(),
    undoCompletion: vi.fn<TaskMenuApiInterface['undoCompletion']>(),
  };
  const refreshTasks = vi.fn();
  const effects = { createId: () => changeId, refreshTasks };
  const actor = createActor(createTaskMenuMachine(taskApi, effects));
  actor.start();
  onTestFinished(() => {
    actor.stop();
  });
  return { actor, taskApi, refreshTasks };
}
