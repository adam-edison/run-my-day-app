import { vi } from 'vitest';

import type { Task } from '../../../src/task/task';
import {
  createTaskEditorMachine,
  type TaskEditorApiInterface,
  type TaskEditorEffects,
} from '../../../src/task-editor/task-editor';
import { startOpenActor } from '../open-actor';
import { createSavingTask } from './saving-task';

export async function startReadyEditor({
  task,
  saveTask = createSavingTask(task),
  markStepDone = vi.fn<TaskEditorApiInterface['markStepDone']>(),
  setStepReady = vi.fn<TaskEditorApiInterface['setStepReady']>(),
  completeTask = vi.fn<TaskEditorApiInterface['completeTask']>(),
  restoreProgress = vi.fn<TaskEditorApiInterface['restoreProgress']>(),
  undoCompletion = vi.fn<TaskEditorApiInterface['undoCompletion']>(),
  copySteps = vi.fn(),
  createId = () => 'c0a80121-7ac0-4b1c-8d2e-3f4a5b6c7d8e',
  editEventId = '5d0c8f1e-2a3b-4c5d-8e6f-7a8b9c0d1e2f',
}: {
  task: Task;
  editEventId?: string;
  saveTask?: TaskEditorApiInterface['saveTask'];
  markStepDone?: TaskEditorApiInterface['markStepDone'];
  setStepReady?: TaskEditorApiInterface['setStepReady'];
  completeTask?: TaskEditorApiInterface['completeTask'];
  restoreProgress?: TaskEditorApiInterface['restoreProgress'];
  undoCompletion?: TaskEditorApiInterface['undoCompletion'];
  copySteps?: TaskEditorEffects['copySteps'];
  createId?: TaskEditorEffects['createId'];
}) {
  const taskApi = {
    getTask: vi.fn().mockResolvedValue({ type: 'loaded', task }),
    saveTask,
    markStepDone,
    setStepReady,
    completeTask,
    restoreProgress,
    undoCompletion,
  };
  const dayAndTimeApi = { listDayAndTimeHistory: vi.fn().mockResolvedValue([]) };
  const machine = createTaskEditorMachine(
    { taskApi, dayAndTimeApi },
    { copySteps, createId },
    { id: task.id, editEventId }
  );
  const actor = await startOpenActor(machine);
  return { actor, taskApi };
}
