import { vi } from 'vitest';
import { createActor } from 'xstate';

import { createTaskViewPickerMachine } from '../../../src/task-view-picker/task-view-picker';

export function startPicker() {
  const machine = createTaskViewPickerMachine({
    listTaskViews: vi.fn().mockResolvedValue([]),
    createTaskView: vi.fn(),
    updateTaskView: vi.fn(),
    renameTaskView: vi.fn(),
    deleteTaskView: vi.fn(),
    saveManualOrder: vi.fn(),
    addToManualOrder: vi.fn(),
  });
  return createActor(machine).start();
}
