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
  copySteps = vi.fn(),
}: {
  task: Task;
  saveTask?: TaskEditorApiInterface['saveTask'];
  copySteps?: TaskEditorEffects['copySteps'];
}) {
  const taskApi = {
    getTask: vi.fn().mockResolvedValue({ type: 'loaded', task }),
    saveTask,
    deleteTask: vi.fn().mockResolvedValue({ type: 'deleted' }),
  };
  const machine = createTaskEditorMachine(taskApi, { copySteps }, task);
  const actor = createActor(machine);
  actor.start();
  onTestFinished(() => {
    actor.stop();
  });
  await vi.waitFor(() => expect(actor.getSnapshot().matches('open')).toBe(true));
  return { actor, taskApi };
}
