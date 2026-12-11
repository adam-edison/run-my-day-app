import { createMachineStore } from '../store/machine-store';
import type { TaskApiInterface, TaskScreenStore } from './task-screen.domain';
import { createTaskScreenMachine } from './task-screen.machine';

export function createTaskScreenStore(taskApi: TaskApiInterface): TaskScreenStore {
  const machine = createTaskScreenMachine(taskApi);

  return createMachineStore(machine);
}
