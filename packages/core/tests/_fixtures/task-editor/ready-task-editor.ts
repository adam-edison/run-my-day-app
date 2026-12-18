import { vi } from 'vitest';

import type { Task } from '../../../src/task/task';
import {
  createTaskEditorMachine,
  type TaskEditorApiInterface,
  type TaskEditorEffects,
} from '../../../src/task-editor/task-editor';
import { startOpenActor } from '../open-actor';

export async function startReadyEditor({
  task,
  saveTask = vi
    .fn<TaskEditorApiInterface['saveTask']>()
    .mockResolvedValue({ type: 'saved', savedTask: { task, editEventId: null } }),
  markStepDone = vi.fn<TaskEditorApiInterface['markStepDone']>(),
  interruptStep,
  completeTask = vi.fn<TaskEditorApiInterface['completeTask']>(),
  restoreProgress = vi.fn<TaskEditorApiInterface['restoreProgress']>(),
  copySteps = vi.fn(),
  editEventId = '5d0c8f1e-2a3b-4c5d-8e6f-7a8b9c0d1e2f',
}: {
  task: Task;
  editEventId?: string;
  saveTask?: TaskEditorApiInterface['saveTask'];
  markStepDone?: TaskEditorApiInterface['markStepDone'];
  interruptStep?: TaskEditorApiInterface['interruptStep'];
  completeTask?: TaskEditorApiInterface['completeTask'];
  restoreProgress?: TaskEditorApiInterface['restoreProgress'];
  copySteps?: TaskEditorEffects['copySteps'];
}) {
  const taskApi = {
    getTask: vi.fn().mockResolvedValue({ type: 'loaded', task }),
    saveTask,
    markStepDone,
    interruptStep: interruptStep ?? vi.fn().mockResolvedValue({ type: 'interrupted', task }),
    completeTask,
    restoreProgress,
  };
  const dayAndTimeApi = { listDayAndTimeHistory: vi.fn().mockResolvedValue([]) };
  const machine = createTaskEditorMachine(
    { taskApi, dayAndTimeApi },
    { copySteps },
    { id: task.id, editEventId }
  );
  const actor = await startOpenActor(machine);
  return { actor, taskApi };
}
