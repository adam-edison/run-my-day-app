import { onTestFinished, vi } from 'vitest';
import { createActor } from 'xstate';

import { createTaskMenuMachine, type TaskMenuApiInterface } from '../../../src/task-menu/task-menu';
import type { TaskMenuEffects } from '../../../src/task-menu/task-menu.domain';

export function startKeptMenu(taskApi: TaskMenuApiInterface) {
  return startActor(taskApi, { createId: () => crypto.randomUUID(), refreshTasks: vi.fn() });
}

export function startMenu(changeId: string) {
  const taskApi = {
    getTask: vi.fn<TaskMenuApiInterface['getTask']>(),
    saveTask: vi.fn<TaskMenuApiInterface['saveTask']>(),
    moveToNextDate: vi.fn<TaskMenuApiInterface['moveToNextDate']>(),
    undoCompletion: vi.fn<TaskMenuApiInterface['undoCompletion']>(),
  };
  const refreshTasks = vi.fn();
  const actor = startActor(taskApi, { createId: () => changeId, refreshTasks });
  return { actor, taskApi, refreshTasks };
}

function startActor(taskApi: TaskMenuApiInterface, effects: TaskMenuEffects) {
  const actor = createActor(createTaskMenuMachine(taskApi, effects));
  actor.start();
  onTestFinished(() => {
    actor.stop();
  });
  return actor;
}
