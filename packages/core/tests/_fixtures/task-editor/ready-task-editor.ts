import { expect, onTestFinished, vi } from 'vitest';
import { createActor } from 'xstate';

import type { Task } from '../../../src/task/task';
import {
  createTaskEditorMachine,
  type TaskEditorApiInterface,
  type TaskEditorEffects,
} from '../../../src/task-editor/task-editor';

export async function startReadyEditor({
  task,
  saveTask = vi
    .fn<TaskEditorApiInterface['saveTask']>()
    .mockResolvedValue({ type: 'saved', savedTask: { task, editEventId: null } }),
  markStepDone = vi.fn<TaskEditorApiInterface['markStepDone']>(),
  completeTask = vi.fn<TaskEditorApiInterface['completeTask']>(),
  reopenStep = vi.fn<TaskEditorApiInterface['reopenStep']>(),
  reopenTask = vi.fn<TaskEditorApiInterface['reopenTask']>(),
  restoreProgress = vi.fn<TaskEditorApiInterface['restoreProgress']>(),
  copySteps = vi.fn(),
  editEventId = '5d0c8f1e-2a3b-4c5d-8e6f-7a8b9c0d1e2f',
}: {
  task: Task;
  editEventId?: string;
  saveTask?: TaskEditorApiInterface['saveTask'];
  markStepDone?: TaskEditorApiInterface['markStepDone'];
  completeTask?: TaskEditorApiInterface['completeTask'];
  reopenStep?: TaskEditorApiInterface['reopenStep'];
  reopenTask?: TaskEditorApiInterface['reopenTask'];
  restoreProgress?: TaskEditorApiInterface['restoreProgress'];
  copySteps?: TaskEditorEffects['copySteps'];
}) {
  const taskApi = {
    getTask: vi.fn().mockResolvedValue({ type: 'loaded', task }),
    saveTask,
    markStepDone,
    completeTask,
    reopenStep,
    reopenTask,
    restoreProgress,
    deleteTask: vi.fn().mockResolvedValue({ type: 'deleted' }),
  };
  const machine = createTaskEditorMachine(taskApi, { copySteps }, { id: task.id, editEventId });
  const actor = createActor(machine);
  actor.start();
  onTestFinished(() => {
    actor.stop();
  });
  await vi.waitFor(() => expect(actor.getSnapshot().matches('open')).toBe(true));
  return { actor, taskApi };
}
